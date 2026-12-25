-- ============================================================
-- 小星星学习岛 — 云端同步接口（v2）
--
-- 为什么另起一套表：
--   线上项目 fscnzyihywubexjydxpz 里虽然有 families / family_state / backups，
--   但列名和仓库 migration 对不上（family_code 列不存在），且 anon 没有任何权限。
--   前端只调用 RPC，不直接读表，所以这里用 ls_ 前缀新建一套表，
--   完全不去碰原有表，零冲突、零数据风险。
--
-- 本文件：只新建表 + 函数 + 授权，不删不改任何现有对象。
-- 执行：Supabase Dashboard → SQL Editor → 整段粘贴 → Run
-- 幂等：可以重复执行。
-- ============================================================

-- ------------------------------------------------------------
-- 表
-- ------------------------------------------------------------
create table if not exists public.ls_families (
  family_code     text primary key,
  parent_code     text not null default '1204',
  failed_attempts int  not null default 0,
  locked_until    timestamptz,
  created_at      timestamptz not null default now()
);

create table if not exists public.ls_family_state (
  family_code text primary key references public.ls_families(family_code) on delete cascade,
  payload     jsonb not null default '{}'::jsonb,
  rev         int   not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.ls_backups (
  id          uuid primary key default gen_random_uuid(),
  family_code text not null references public.ls_families(family_code) on delete cascade,
  payload     jsonb not null,
  rev         int   not null,
  created_at  timestamptz not null default now()
);

create index if not exists idx_ls_backups_family_created
  on public.ls_backups(family_code, created_at desc);

-- RLS 打开；函数是 SECURITY DEFINER，走的是定义者权限，不依赖这些策略。
alter table public.ls_families     enable row level security;
alter table public.ls_family_state enable row level security;
alter table public.ls_backups      enable row level security;

drop policy if exists "ls_families_all" on public.ls_families;
create policy "ls_families_all" on public.ls_families
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "ls_state_all" on public.ls_family_state;
create policy "ls_state_all" on public.ls_family_state
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "ls_backups_all" on public.ls_backups;
create policy "ls_backups_all" on public.ls_backups
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.ls_families     to anon, authenticated;
grant select, insert, update, delete on public.ls_family_state to anon, authenticated;
grant select, insert, update, delete on public.ls_backups      to anon, authenticated;

-- ------------------------------------------------------------
-- 1. load_state(p_code) → { ok, rev, payload }
-- ------------------------------------------------------------
create or replace function public.load_state(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  select rev, payload into v_rev, v_payload
  from ls_family_state
  where family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  return jsonb_build_object('ok', true, 'rev', v_rev, 'payload', v_payload);
end;
$$;

-- ------------------------------------------------------------
-- 2. create_family(p_code, p_child) → { ok, err }
-- ------------------------------------------------------------
create or replace function public.create_family(p_code text, p_child text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  if exists (select 1 from ls_families where family_code = p_code) then
    return jsonb_build_object('ok', false, 'err', 'code_taken');
  end if;

  insert into ls_families (family_code)
  values (p_code)
  on conflict (family_code) do nothing;

  insert into ls_family_state (family_code, payload, rev, updated_at)
  values (p_code, '{}'::jsonb, 0, now())
  on conflict (family_code) do nothing;

  return jsonb_build_object('ok', true, 'rev', 0);
end;
$$;

-- ------------------------------------------------------------
-- 3. save_state(p_code, p_payload, p_rev, p_device) → { ok, rev[, payload] }
--    乐观锁：rev 一致才写并 +1；不一致返回服务器 rev + payload。
-- ------------------------------------------------------------
create or replace function public.save_state(
  p_code text,
  p_payload jsonb,
  p_rev int,
  p_device text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  insert into ls_families (family_code)
  values (p_code)
  on conflict (family_code) do nothing;

  select rev, payload into v_rev, v_payload
  from ls_family_state
  where family_code = p_code
  for update;

  if not found then
    insert into ls_family_state (family_code, payload, rev, updated_at)
    values (p_code, coalesce(p_payload, '{}'::jsonb), 1, now());
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  if v_rev <> coalesce(p_rev, -1) then
    return jsonb_build_object('ok', false, 'err', 'conflict', 'rev', v_rev, 'payload', v_payload);
  end if;

  update ls_family_state
     set payload = coalesce(p_payload, '{}'::jsonb),
         rev = v_rev + 1,
         updated_at = now()
   where family_code = p_code;

  return jsonb_build_object('ok', true, 'rev', v_rev + 1);
end;
$$;

-- ------------------------------------------------------------
-- 4. snapshot(p_code) → { ok, rev }
-- ------------------------------------------------------------
create or replace function public.snapshot(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  select rev, payload into v_rev, v_payload
  from ls_family_state
  where family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  insert into ls_backups (family_code, payload, rev)
  values (p_code, v_payload, v_rev);

  delete from ls_backups
  where family_code = p_code
    and created_at < now() - interval '30 days';

  return jsonb_build_object('ok', true, 'rev', v_rev);
end;
$$;

-- ------------------------------------------------------------
-- 5. check_parent(p_code, p_pin) → boolean
-- ------------------------------------------------------------
create or replace function public.check_parent(p_code text, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_parent text;
  v_failed int;
  v_locked timestamptz;
begin
  select parent_code, failed_attempts, locked_until
    into v_parent, v_failed, v_locked
  from ls_families
  where family_code = p_code;

  if not found then
    return false;
  end if;

  if v_locked is not null and v_locked > now() then
    return false;
  end if;

  if p_pin is not null and p_pin = v_parent then
    update ls_families
       set failed_attempts = 0, locked_until = null
     where family_code = p_code;
    return true;
  end if;

  v_failed := coalesce(v_failed, 0) + 1;

  update ls_families
     set failed_attempts = v_failed,
         locked_until = case
           when v_failed >= 5 then now() + interval '10 minutes'
           else null
         end
   where family_code = p_code;

  return false;
end;
$$;

-- ------------------------------------------------------------
-- 6. list_backups(p_code) → table(id, created_at, rev)
-- ------------------------------------------------------------
create or replace function public.list_backups(p_code text)
returns table (id uuid, created_at timestamptz, rev int)
language sql
security definer
set search_path = public
as $$
  select b.id, b.created_at, b.rev
  from ls_backups b
  where b.family_code = p_code
  order by b.created_at desc
  limit 30;
$$;

-- ------------------------------------------------------------
-- 7. restore_backup(p_code, p_backup_id) → { ok, rev }
-- ------------------------------------------------------------
create or replace function public.restore_backup(p_code text, p_backup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
  v_cur int;
begin
  select payload into v_payload
  from ls_backups
  where id = p_backup_id and family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  select rev into v_cur
  from ls_family_state
  where family_code = p_code
  for update;

  if not found then
    insert into ls_family_state (family_code, payload, rev, updated_at)
    values (p_code, v_payload, 1, now());
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  update ls_family_state
     set payload = v_payload,
         rev = v_cur + 1,
         updated_at = now()
   where family_code = p_code;

  return jsonb_build_object('ok', true, 'rev', v_cur + 1);
end;
$$;

-- ------------------------------------------------------------
-- 授权 + 刷新 PostgREST 缓存
-- ------------------------------------------------------------
grant execute on function public.load_state(text)                   to anon, authenticated;
grant execute on function public.create_family(text, text)          to anon, authenticated;
grant execute on function public.save_state(text, jsonb, int, text) to anon, authenticated;
grant execute on function public.snapshot(text)                     to anon, authenticated;
grant execute on function public.check_parent(text, text)           to anon, authenticated;
grant execute on function public.list_backups(text)                 to anon, authenticated;
grant execute on function public.restore_backup(text, uuid)         to anon, authenticated;

notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- 自检：执行完这里应该返回 ok / rev / payload 三行
-- ------------------------------------------------------------
-- select public.create_family('SELFTEST1', '测试');
-- select public.save_state('SELFTEST1', '{"stars":300}'::jsonb, 0, 'selftest');
-- select public.load_state('SELFTEST1');
-- select public.snapshot('SELFTEST1');
-- select public.list_backups('SELFTEST1');
-- 清理测试数据：
-- delete from public.ls_families where family_code = 'SELFTEST1';
