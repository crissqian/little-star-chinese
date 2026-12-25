-- 第一方匿名事件统计表（严格遵守 COPPA / GDPR-K：无 PII、无设备指纹、仅记录脱敏哈希与功能事件）
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  family_hash text not null,
  event_name text not null check (
    event_name in (
      'signup',
      'first_task_done',
      'day3_retained',
      'report_viewed',
      'share_clicked',
      'paid_intent'
    )
  ),
  event_props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_name_time
  on public.analytics_events (event_name, created_at desc);

alter table public.analytics_events enable row level security;

-- 允许前端匿名/已登录写入第一方非敏感事件，不允许公开读取明细
create policy "Allow insert analytics_events"
  on public.analytics_events
  for insert
  to anon, authenticated
  with check (true);
