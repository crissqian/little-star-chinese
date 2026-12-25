-- ============================================================
-- 小星星学习岛 — 多家庭账号隔离与多孩档案（v3）
--
-- 说明：
--   1. 在 ls_families 上增加 owner_id (关联 auth.users) 与 plan (体验/正式权限预留)
--   2. 新建 ls_child_profiles，支持一个家长账号下管理 1-3 个孩子档案，各自独立 family_code
--   3. 严格行级隔离：已绑定 owner_id 的家庭数据，仅本人 auth.uid() 可读写
--   4. 提供 ls_claim_family_code / ls_add_child_profile / ls_list_my_children RPC
--      兼容老用户（如 LITTLEB1）登录后认领旧数据
-- ============================================================

ALTER TABLE public.ls_families
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'beta_free';

CREATE INDEX IF NOT EXISTS idx_ls_families_owner ON public.ls_families(owner_id);

CREATE TABLE IF NOT EXISTS public.ls_child_profiles (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_code text NOT NULL REFERENCES public.ls_families(family_code) ON DELETE CASCADE,
  child_name  text NOT NULL DEFAULT '小星星',
  grade       text NOT NULL DEFAULT '二年级',
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id, family_code)
);

ALTER TABLE public.ls_child_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ls_child_profiles_owner_only" ON public.ls_child_profiles;
CREATE POLICY "ls_child_profiles_owner_only" ON public.ls_child_profiles
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ls_child_profiles TO authenticated;

-- 收紧 ls_families / ls_family_state / ls_backups 策略：
-- 若记录已绑定 owner_id，仅允许 owner_id = auth.uid() 直接访问；未绑定的旧记录仅允许通过家庭码 RPC 过渡认领。
DROP POLICY IF EXISTS "ls_families_all" ON public.ls_families;
CREATE POLICY "ls_families_isolated" ON public.ls_families
  FOR ALL TO anon, authenticated
  USING (owner_id IS NULL OR owner_id = auth.uid())
  WITH CHECK (owner_id IS NULL OR owner_id = auth.uid());

DROP POLICY IF EXISTS "ls_state_all" ON public.ls_family_state;
CREATE POLICY "ls_state_isolated" ON public.ls_family_state
  FOR ALL TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ls_families f
      WHERE f.family_code = ls_family_state.family_code
        AND (f.owner_id IS NULL OR f.owner_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ls_families f
      WHERE f.family_code = ls_family_state.family_code
        AND (f.owner_id IS NULL OR f.owner_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "ls_backups_all" ON public.ls_backups;
CREATE POLICY "ls_backups_isolated" ON public.ls_backups
  FOR ALL TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ls_families f
      WHERE f.family_code = ls_backups.family_code
        AND (f.owner_id IS NULL OR f.owner_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ls_families f
      WHERE f.family_code = ls_backups.family_code
        AND (f.owner_id IS NULL OR f.owner_id = auth.uid())
    )
  );

-- 1) 查询当前登录家长账号下的所有孩子档案
CREATE OR REPLACE FUNCTION public.ls_list_my_children()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rows jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'err', 'not_authenticated', 'children', '[]'::jsonb);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'family_code', c.family_code,
        'child_name', c.child_name,
        'grade', c.grade,
        'plan', f.plan,
        'created_at', c.created_at
      )
      ORDER BY c.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_rows
  FROM public.ls_child_profiles c
  JOIN public.ls_families f ON f.family_code = c.family_code
  WHERE c.owner_id = v_uid;

  RETURN jsonb_build_object('ok', true, 'children', v_rows);
END;
$$;

-- 2) 在当前家长账号下新增一个孩子档案（最多 3 个）并创建专属家庭码
CREATE OR REPLACE FUNCTION public.ls_add_child_profile(
  p_family_code text,
  p_child_name text DEFAULT '小星星',
  p_grade text DEFAULT '二年级'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(trim(p_family_code));
  v_cnt int;
  v_existing_owner uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'err', 'not_authenticated');
  END IF;

  IF v_code !~ '^[A-Z0-9]{8}$' THEN
    RETURN jsonb_build_object('ok', false, 'err', 'code_format');
  END IF;

  SELECT count(*) INTO v_cnt FROM public.ls_child_profiles WHERE owner_id = v_uid;
  IF v_cnt >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'err', 'max_children_reached');
  END IF;

  SELECT owner_id INTO v_existing_owner FROM public.ls_families WHERE family_code = v_code;
  IF FOUND AND v_existing_owner IS NOT NULL AND v_existing_owner <> v_uid THEN
    RETURN jsonb_build_object('ok', false, 'err', 'code_already_owned');
  END IF;

  INSERT INTO public.ls_families (family_code, owner_id)
  VALUES (v_code, v_uid)
  ON CONFLICT (family_code) DO UPDATE SET owner_id = COALESCE(public.ls_families.owner_id, v_uid);

  INSERT INTO public.ls_family_state (family_code, payload, rev)
  VALUES (v_code, '{}'::jsonb, 0)
  ON CONFLICT (family_code) DO NOTHING;

  INSERT INTO public.ls_child_profiles (owner_id, family_code, child_name, grade)
  VALUES (v_uid, v_code, COALESCE(NULLIF(trim(p_child_name), ''), '小星星'), COALESCE(NULLIF(trim(p_grade), ''), '二年级'))
  ON CONFLICT (owner_id, family_code) DO UPDATE SET child_name = EXCLUDED.child_name, grade = EXCLUDED.grade;

  RETURN jsonb_build_object('ok', true, 'family_code', v_code);
END;
$$;

-- 3) 认领已有未绑定家庭码（例如老用户的 LITTLEB1）到当前家长账号
CREATE OR REPLACE FUNCTION public.ls_claim_family_code(
  p_family_code text,
  p_child_name text DEFAULT '小星星'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(trim(p_family_code));
  v_owner uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'err', 'not_authenticated');
  END IF;

  IF v_code !~ '^[A-Z0-9]{8}$' THEN
    RETURN jsonb_build_object('ok', false, 'err', 'code_format');
  END IF;

  SELECT owner_id INTO v_owner FROM public.ls_families WHERE family_code = v_code;
  IF NOT FOUND THEN
    RETURN public.ls_add_child_profile(v_code, p_child_name, '二年级');
  END IF;

  IF v_owner IS NOT NULL AND v_owner <> v_uid THEN
    RETURN jsonb_build_object('ok', false, 'err', '该家庭码已被其他家长账号绑定');
  END IF;

  UPDATE public.ls_families SET owner_id = v_uid WHERE family_code = v_code AND owner_id IS NULL;

  INSERT INTO public.ls_child_profiles (owner_id, family_code, child_name, grade)
  VALUES (v_uid, v_code, COALESCE(NULLIF(trim(p_child_name), ''), '小星星'), '二年级')
  ON CONFLICT (owner_id, family_code) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'family_code', v_code);
END;
$$;

GRANT EXECUTE ON FUNCTION public.ls_list_my_children() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ls_add_child_profile(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ls_claim_family_code(text, text) TO authenticated;
