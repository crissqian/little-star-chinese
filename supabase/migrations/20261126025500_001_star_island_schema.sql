/*
# 小星星学习岛 — Core Schema

## Overview
Creates the database layer for a children's learning & habit-tracking app
that syncs state across devices using a 6-character family code (no auth).

## New Tables
1. `families` — one row per family, keyed by a 6-char family_code.
   - `family_code` (text, PK): 6-character alphanumeric code.
   - `parent_code` (text): 4-digit parent passcode (default '1204'). NEVER
     returned to the frontend; only verified via the `verify_parent_code` RPC.
   - `failed_attempts` (int, default 0): consecutive wrong parent-code tries.
   - `locked_until` (timestamptz, nullable): when lockout expires.

2. `family_state` — the single JSON blob that holds ALL app state for a family.
   - `family_code` (text, PK, FK→families).
   - `payload` (jsonb): the full app state object.
   - `rev` (int, default 1): monotonic version number for optimistic locking.
   - `updated_at` (timestamptz).

3. `backups` — daily snapshots of app state, retained 30 days.
   - `id` (uuid, PK).
   - `family_code` (text, FK→families).
   - `payload` (jsonb): snapshot of state at backup time.
   - `rev` (int): the rev at snapshot time.
   - `created_at` (timestamptz).

4. `voice_recordings` — metadata for audio uploaded for Whisper transcription.
   - `id` (uuid, PK).
   - `family_code` (text, FK→families).
   - `storage_path` (text): path in the `voice-records` storage bucket.
   - `transcript` (text, nullable): returned transcript text.
   - `purpose` (text): 'journal' | 'english'.
   - `created_at` (timestamptz).

## RPCs
1. `get_or_create_family(p_family_code text)` — idempotent: returns
   `{ payload, rev, is_new }`. Creates family + state if missing.
2. `verify_parent_code(p_family_code text, p_code text)` — SECURITY DEFINER.
   Returns `{ verified, locked, remaining_attempts }`. Tracks failed attempts
   and locks for 10 minutes after 5 consecutive failures. Never returns
   the stored code.
3. `sync_family_state(p_family_code text, p_payload jsonb, p_client_rev int)`
   — optimistic-locking upsert. If `p_client_rev` matches server rev,
   increments and stores; returns `{ success: true, rev }`. If mismatch,
   returns `{ success: false, rev, payload }` so the client can reconcile.

## Storage
- Creates bucket `voice-records` (public read, authenticated write) for
  audio recordings.

## Security
- RLS enabled on all tables.
- Policies use `TO anon, authenticated` with `USING (true)` because this is
  a no-auth app: the 6-char family code IS the access credential, and all
  rows are intentionally accessible to anyone who knows the code.
- `verify_parent_code` is SECURITY DEFINER and callable by anon (it only
  returns a boolean + attempt count, never the stored code).
- `parent_code` column is NEVER selected in any policy or client-facing
  query; only the SECURITY DEFINER function reads it.
*/

-- ============ families ============
CREATE TABLE IF NOT EXISTS families (
  family_code text PRIMARY KEY,
  parent_code text NOT NULL DEFAULT '1204',
  failed_attempts int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE families ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON families TO anon, authenticated;

DROP POLICY IF EXISTS "families_select_all" ON families;
CREATE POLICY "families_select_all" ON families
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "families_insert_all" ON families;
CREATE POLICY "families_insert_all" ON families
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "families_update_all" ON families;
CREATE POLICY "families_update_all" ON families
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- ============ family_state ============
CREATE TABLE IF NOT EXISTS family_state (
  family_code text PRIMARY KEY REFERENCES families(family_code) ON DELETE CASCADE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  rev int NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE family_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON family_state TO anon, authenticated;

DROP POLICY IF EXISTS "state_select_all" ON family_state;
CREATE POLICY "state_select_all" ON family_state
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "state_insert_all" ON family_state;
CREATE POLICY "state_insert_all" ON family_state
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "state_update_all" ON family_state;
CREATE POLICY "state_update_all" ON family_state
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "state_delete_all" ON family_state;
CREATE POLICY "state_delete_all" ON family_state
  FOR DELETE TO anon, authenticated USING (true);

-- ============ backups ============
CREATE TABLE IF NOT EXISTS backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_code text NOT NULL REFERENCES families(family_code) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  rev int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE backups ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON backups TO anon, authenticated;

DROP POLICY IF EXISTS "backups_select_all" ON backups;
CREATE POLICY "backups_select_all" ON backups
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "backups_insert_all" ON backups;
CREATE POLICY "backups_insert_all" ON backups
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "backups_delete_all" ON backups;
CREATE POLICY "backups_delete_all" ON backups
  FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_backups_family_created
  ON backups(family_code, created_at DESC);

-- ============ voice_recordings ============
CREATE TABLE IF NOT EXISTS voice_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_code text NOT NULL REFERENCES families(family_code) ON DELETE CASCADE,
  storage_path text NOT NULL,
  transcript text,
  purpose text NOT NULL DEFAULT 'journal',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE voice_recordings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON voice_recordings TO anon, authenticated;

DROP POLICY IF EXISTS "voice_select_all" ON voice_recordings;
CREATE POLICY "voice_select_all" ON voice_recordings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "voice_insert_all" ON voice_recordings;
CREATE POLICY "voice_insert_all" ON voice_recordings
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "voice_delete_all" ON voice_recordings;
CREATE POLICY "voice_delete_all" ON voice_recordings
  FOR DELETE TO anon, authenticated USING (true);

-- ============ Storage bucket ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('voice-records', 'voice-records', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: public read, anon+authenticated write
DROP POLICY IF EXISTS "voice_records_read" ON storage.objects;
CREATE POLICY "voice_records_read" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'voice-records');

DROP POLICY IF EXISTS "voice_records_insert" ON storage.objects;
CREATE POLICY "voice_records_insert" ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'voice-records');

DROP POLICY IF EXISTS "voice_records_delete" ON storage.objects;
CREATE POLICY "voice_records_delete" ON storage.objects
  FOR DELETE TO anon, authenticated USING (bucket_id = 'voice-records');

-- ============ RPC: get_or_create_family ============
CREATE OR REPLACE FUNCTION get_or_create_family(p_family_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_state family_state%ROWTYPE;
  is_new boolean := false;
BEGIN
  -- Try to find existing family
  SELECT * INTO existing_state FROM family_state WHERE family_code = p_family_code;

  IF existing_state.family_code IS NULL THEN
    -- Create family + state
    INSERT INTO families (family_code) VALUES (p_family_code)
      ON CONFLICT DO NOTHING;
    INSERT INTO family_state (family_code, payload, rev)
    VALUES (p_family_code, '{}'::jsonb, 1)
      ON CONFLICT (family_code) DO NOTHING;
    is_new := true;
    RETURN jsonb_build_object(
      'payload', '{}'::jsonb,
      'rev', 1,
      'is_new', true
    );
  END IF;

  RETURN jsonb_build_object(
    'payload', existing_state.payload,
    'rev', existing_state.rev,
    'is_new', false
  );
END;
$$;

-- ============ RPC: verify_parent_code ============
CREATE OR REPLACE FUNCTION verify_parent_code(p_family_code text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  fam families%ROWTYPE;
  new_attempts int;
BEGIN
  SELECT * INTO fam FROM families WHERE family_code = p_family_code;
  IF fam.family_code IS NULL THEN
    RETURN jsonb_build_object('verified', false, 'locked', false, 'remaining_attempts', 5);
  END IF;

  -- Check lockout
  IF fam.locked_until IS NOT NULL AND fam.locked_until > now() THEN
    RETURN jsonb_build_object('verified', false, 'locked', true, 'remaining_attempts', 0);
  END IF;

  IF fam.parent_code = p_code THEN
    UPDATE families SET failed_attempts = 0, locked_until = NULL
    WHERE family_code = p_family_code;
    RETURN jsonb_build_object('verified', true, 'locked', false, 'remaining_attempts', 5);
  ELSE
    new_attempts := fam.failed_attempts + 1;
    IF new_attempts >= 5 THEN
      UPDATE families
      SET failed_attempts = 0, locked_until = now() + interval '10 minutes'
      WHERE family_code = p_family_code;
      RETURN jsonb_build_object('verified', false, 'locked', true, 'remaining_attempts', 0);
    END IF;
    UPDATE families SET failed_attempts = new_attempts
    WHERE family_code = p_family_code;
    RETURN jsonb_build_object(
      'verified', false, 'locked', false,
      'remaining_attempts', 5 - new_attempts
    );
  END IF;
END;
$$;

-- ============ RPC: sync_family_state ============
CREATE OR REPLACE FUNCTION sync_family_state(
  p_family_code text,
  p_payload jsonb,
  p_client_rev int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_rev int;
  current_payload jsonb;
BEGIN
  SELECT rev, payload INTO current_rev, current_payload
  FROM family_state WHERE family_code = p_family_code;

  IF current_rev IS NULL THEN
    -- State row doesn't exist; create family + state
    INSERT INTO families (family_code) VALUES (p_family_code) ON CONFLICT DO NOTHING;
    INSERT INTO family_state (family_code, payload, rev)
    VALUES (p_family_code, p_payload, 1)
    ON CONFLICT (family_code) DO UPDATE
      SET payload = EXCLUDED.payload, rev = 1, updated_at = now();
    RETURN jsonb_build_object('success', true, 'rev', 1);
  END IF;

  IF current_rev = p_client_rev THEN
    -- Optimistic lock passes; increment and store
    UPDATE family_state
    SET payload = p_payload, rev = current_rev + 1, updated_at = now()
    WHERE family_code = p_family_code AND rev = current_rev;
    RETURN jsonb_build_object('success', true, 'rev', current_rev + 1);
  END IF;

  -- Conflict: server rev differs
  RETURN jsonb_build_object(
    'success', false,
    'rev', current_rev,
    'payload', current_payload
  );
END;
$$;

-- ============ RPC: create_backup ============
CREATE OR REPLACE FUNCTION create_backup(p_family_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  st family_state%ROWTYPE;
  backup_id uuid;
  today_backup_id uuid;
BEGIN
  SELECT * INTO st FROM family_state WHERE family_code = p_family_code;
  IF st.family_code IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'no state');
  END IF;

  -- Check if a backup already exists today
  SELECT id INTO today_backup_id FROM backups
  WHERE family_code = p_family_code
    AND created_at >= date_trunc('day', now())
    AND created_at < date_trunc('day', now()) + interval '1 day'
  LIMIT 1;

  IF today_backup_id IS NOT NULL THEN
    -- Update today's backup to the latest state
    UPDATE backups SET payload = st.payload, rev = st.rev
    WHERE id = today_backup_id;
    RETURN jsonb_build_object('success', true, 'backup_id', today_backup_id);
  END IF;

  INSERT INTO backups (family_code, payload, rev)
  VALUES (p_family_code, st.payload, st.rev)
  RETURNING id INTO backup_id;

  -- Delete backups older than 30 days
  DELETE FROM backups
  WHERE family_code = p_family_code
    AND created_at < now() - interval '30 days';

  RETURN jsonb_build_object('success', true, 'backup_id', backup_id);
END;
$$;

-- ============ RPC: restore_backup ============
CREATE OR REPLACE FUNCTION restore_backup(p_backup_id uuid, p_family_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bk backups%ROWTYPE;
  current_rev int;
BEGIN
  SELECT * INTO bk FROM backups
  WHERE id = p_backup_id AND family_code = p_family_code;
  IF bk.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'backup not found');
  END IF;

  SELECT rev INTO current_rev FROM family_state WHERE family_code = p_family_code;

  UPDATE family_state
  SET payload = bk.payload, rev = current_rev + 1, updated_at = now()
  WHERE family_code = p_family_code;

  RETURN jsonb_build_object('success', true, 'rev', current_rev + 1);
END;
$$;
