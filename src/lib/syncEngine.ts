import { supabase } from '@/lib/supabaseClient';
import type { AppState } from '@/types';
import { createDefaultState, migrateRewardCatalog, migrateAppState } from '@/lib/defaultState';
import { trackEvent } from '@/lib/analytics';

export const GUEST_FAMILY_CODE = 'GUEST001';

export function isGuestMode(code?: string): boolean {
  return (code ?? getStoredFamilyCode()) === GUEST_FAMILY_CODE;
}

const LOCAL_KEY = 'star_island_state';
const CODE_KEY = 'star_island_family_code';
const SYNC_DEBOUNCE_MS = 2000;

type ConflictHandler = () => void;

let currentState: AppState | null = null;
let currentRev = 0;
let currentDevice = '';
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let listeners: Array<(s: AppState) => void> = [];
let isSyncing = false;
let conflictHandler: ConflictHandler | null = null;
let conflictBanner = false;
let initError = '';

// 云端连通状态：早期版本同步失败是静默的，界面上完全看不出来，
// 结果孩子攒的星星只在本地存了一周。这里显式记录，首页给出提示。
let cloudOk = true;
let cloudError = '';

export function getCloudStatus(): { ok: boolean; error: string } {
  return { ok: cloudOk, error: cloudError };
}

// ---- Device ID ----

function getDeviceId(): string {
  let id = localStorage.getItem('star_island_device');
  if (!id) {
    id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('star_island_device', id);
  }
  return id;
}

// ---- Local cache ----

function localKeyFor(familyCode?: string): string {
  const code = familyCode || getStoredFamilyCode();
  return code ? `${LOCAL_KEY}_${code}` : LOCAL_KEY;
}

function loadLocalCache(familyCode?: string): AppState | null {
  try {
    const code = familyCode || getStoredFamilyCode();
    const namespaced = code ? localStorage.getItem(localKeyFor(code)) : null;
    const raw = namespaced || localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (code && parsed.familyCode && parsed.familyCode !== code) {
      return null;
    }
    // 旧缓存就地升级：奖励价目表对齐 + 补齐新字段（都只动结构，不动余额）
    const catalogChanged = migrateRewardCatalog(parsed);
    const shapeChanged = migrateAppState(parsed);
    if (catalogChanged || shapeChanged || (!namespaced && code)) {
      localStorage.setItem(localKeyFor(code || parsed.familyCode), JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveLocalCache(state: AppState) {
  localStorage.setItem(localKeyFor(state.familyCode), JSON.stringify(state));
}

/** 只读地看一眼本机缓存，用于「先渲染再同步」的秒开路径 */
export function peekLocalCache(): AppState | null {
  const cached = loadLocalCache();
  if (cached) currentDevice = currentDevice || getDeviceId();
  return cached;
}

// ---- Family code ----

export function getStoredFamilyCode(): string {
  return localStorage.getItem(CODE_KEY) || '';
}

export function setStoredFamilyCode(code: string) {
  localStorage.setItem(CODE_KEY, code);
}

// ---- Listeners ----

export function subscribeState(fn: (s: AppState) => void): () => void {
  listeners.push(fn);
  if (currentState) fn(currentState);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

function notifyListeners() {
  if (!currentState) return;
  listeners.forEach((fn) => fn(currentState!));
}

export function getState(): AppState {
  return currentState!;
}

export function hasConflict(): boolean {
  return conflictBanner;
}

export function clearConflict() {
  conflictBanner = false;
}

export function setConflictHandler(handler: ConflictHandler) {
  conflictHandler = handler;
}

export function getInitError(): string {
  return initError;
}

// ---- Merge payload into AppState ----

function mergePayload(familyCode: string, payload: Record<string, unknown> | null | undefined): AppState {
  if (!payload || Object.keys(payload).length === 0) {
    return createDefaultState(familyCode);
  }
  const def = createDefaultState(familyCode);
  const merged = { ...def, ...payload, familyCode } as AppState;
  // Normalize garden: old shape was array, new shape is { plots: GardenPlot[] }
  const rawGarden = (payload as Record<string, unknown>).garden;
  if (!rawGarden || typeof rawGarden !== 'object' || !Array.isArray((rawGarden as { plots?: unknown }).plots)) {
    merged.garden = def.garden;
  }
  // 云端旧数据里的奖励价目表同样升级到当前版本（只动价格/名称，余额与记录保留）
  migrateRewardCatalog(merged);
  migrateAppState(merged);
  return merged;
}

// ---- Normalize RPC result: user RPCs may return { ok, err, ... } ----

interface RpcResult {
  ok?: boolean;
  err?: string;
  rev?: number;
  payload?: Record<string, unknown> | null;
}

function extractRpc(data: unknown): RpcResult {
  if (data === null || data === undefined) return { ok: false, err: 'empty' };
  if (typeof data === 'boolean') return { ok: data };
  if (typeof data === 'object') return data as RpcResult;
  return { ok: false, err: 'unknown format' };
}

// ---- 回到前台时补拉云端 ----
//
// 为什么需要：页面长时间开着不动时，云端被别的设备改了，本机完全感知不到，
// 会一直显示旧的数字（孩子会以为星星丢了）。这里在重新获得焦点时拉一次，
// 只有云端 rev 更大才覆盖本地，避免把刚改还没推上去的内容冲掉。

export async function pullFromCloud(): Promise<boolean> {
  const code = getStoredFamilyCode();
  if (!code || !currentState) return false;
  // 有本地改动还在等推送（2 秒防抖）时不要拉，否则会覆盖掉刚做的操作
  if (isSyncing || debounceTimer) return false;
  isSyncing = true;
  try {
    const { data, error } = await supabase.rpc('load_state', { p_code: code });
    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端未连接';
      return false;
    }
    cloudOk = true;
    cloudError = '';
    const lr = extractRpc(data);
    const hasPayload = !!lr.payload && Object.keys(lr.payload).length > 0;
    const remoteRev = lr.rev || 0;
    if (hasPayload && remoteRev > currentRev) {
      const remote = mergePayload(code, lr.payload);
      remote.rev = remoteRev;
      currentState = remote;
      currentRev = remoteRev;
      saveLocalCache(remote);
      notifyListeners();
      return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    isSyncing = false;
  }
}

// ---- Init: load_state, create_family if empty ----

export async function initState(familyCode: string): Promise<AppState> {
  setStoredFamilyCode(familyCode);
  currentDevice = getDeviceId();
  isSyncing = true;
  initError = '';

  // 游客试玩模式：完全跑在本地，不请求或污染 Supabase
  if (familyCode === GUEST_FAMILY_CODE) {
    try {
      cloudOk = false;
      cloudError = '游客试玩模式（仅存本机）';
      const cached = loadLocalCache(GUEST_FAMILY_CODE);
      if (cached) {
        currentState = cached;
        currentRev = cached.rev || 0;
      } else {
        currentState = createDefaultState(GUEST_FAMILY_CODE);
        currentRev = 0;
        saveLocalCache(currentState);
      }
      return currentState;
    } finally {
      isSyncing = false;
      notifyListeners();
    }
  }

  try {
    // 1) Try load_state
    const { data: loadData, error: loadError } = await supabase.rpc('load_state', {
      p_code: familyCode,
    });

    if (loadError) {
      // Network or RPC error — fall back to local cache
      cloudOk = false;
      cloudError = loadError.message || '云端未连接';
      const cached = loadLocalCache();
      if (cached) {
        currentState = cached;
        currentRev = cached.rev || 0;
      } else {
        currentState = createDefaultState(familyCode);
        currentRev = 0;
        saveLocalCache(currentState);
      }
      return currentState;
    }

    const lr = extractRpc(loadData);
    cloudOk = true;
    cloudError = '';
    const hasPayload = lr.payload && Object.keys(lr.payload).length > 0;

    // 2) If empty / no row → create_family
    if (!hasPayload) {
      const def = createDefaultState(familyCode);

      // 关键：云端还没有这个家庭时，优先把「本机已有数据」或「游客试玩进度」推上去。
      const guestCached = loadLocalCache(GUEST_FAMILY_CODE);
      const cached = loadLocalCache();
      let initial = cached ?? def;
      if (!cached && guestCached && guestCached.answerRecords.length > 0) {
        initial = {
          ...def,
          stars: Math.max(def.stars, guestCached.stars),
          answerRecords: guestCached.answerRecords,
          itemLog: guestCached.itemLog,
          todayGrid: guestCached.todayGrid,
        };
        try {
          localStorage.removeItem(localKeyFor(GUEST_FAMILY_CODE));
        } catch {
          // ignore
        }
      }

      // Try create_family
      const { data: createData, error: createError } = await supabase.rpc('create_family', {
        p_code: familyCode,
        p_child: initial.childName,
      });

      let familyExists = false;

      if (createError) {
        // Network error — fall back to local state
        cloudOk = false;
        cloudError = createError.message || '云端未连接';
        currentState = initial;
        currentRev = initial.rev || 0;
        saveLocalCache(initial);
        return currentState;
      }

      const cr = extractRpc(createData);

      if (cr.ok === false) {
        if (cr.err === 'code_taken' || cr.err === 'exists') {
          // Family already exists — load its state
          familyExists = true;
        } else {
          initError = cr.err || '创建家庭失败';
          currentState = initial;
          currentRev = initial.rev || 0;
          saveLocalCache(initial);
          return currentState;
        }
      }

      if (familyExists) {
        // Reload state for existing family
        const { data: reloadData, error: reloadError } = await supabase.rpc('load_state', {
          p_code: familyCode,
        });

        if (!reloadError && reloadData) {
          const rr = extractRpc(reloadData);
          if (rr.payload && Object.keys(rr.payload).length > 0) {
            currentState = mergePayload(familyCode, rr.payload);
            currentRev = rr.rev || 0;
            currentState.rev = currentRev;
            saveLocalCache(currentState);
            return currentState;
          }
        }
        // Fallback: 云端仍为空，退回本机数据
        currentState = initial;
        currentRev = initial.rev || 0;
        saveLocalCache(initial);
        return currentState;
      }

      // New family created — save initial state（把本机数据推上云）
      const payload = JSON.parse(JSON.stringify(initial)) as Record<string, unknown>;
      const { data: saveData, error: saveError } = await supabase.rpc('save_state', {
        p_code: familyCode,
        p_payload: payload,
        p_rev: 0,
        p_device: currentDevice,
      });

      if (!saveError && saveData) {
        const sr = extractRpc(saveData);
        if (sr.rev && sr.rev > 0 && !sr.payload) {
          currentRev = sr.rev;
          initial.rev = sr.rev;
        }
      }
      currentState = initial;
      saveLocalCache(initial);
      return currentState;
    }

    // 3) Existing state — merge
    currentState = mergePayload(familyCode, lr.payload);
    currentRev = lr.rev || 0;
    currentState.rev = currentRev;
    saveLocalCache(currentState);
    return currentState;

  } catch (err) {
    initError = err instanceof Error ? err.message : '初始化失败';
    // Last resort: local cache or default
    const cached = loadLocalCache();
    if (cached) {
      currentState = cached;
      currentRev = cached.rev || 0;
    } else {
      currentState = createDefaultState(familyCode);
      currentRev = 0;
      saveLocalCache(currentState);
    }
    return currentState;

  } finally {
    isSyncing = false;
    notifyListeners();
  }
}

// ---- Update state (called by UI) ----

export function updateState(updater: (s: AppState) => void): void {
  if (!currentState) return;
  const prevAnswered = currentState.answerRecords.reduce((n, r) => n + r.correct + r.wrong, 0);
  const draft: AppState = JSON.parse(JSON.stringify(currentState));
  updater(draft);
  currentState = draft;
  saveLocalCache(draft);
  notifyListeners();
  scheduleCloudSync();

  if (draft.familyCode !== GUEST_FAMILY_CODE) {
    const nowAnswered = draft.answerRecords.reduce((n, r) => n + r.correct + r.wrong, 0);
    if (prevAnswered === 0 && nowAnswered > 0) {
      void trackEvent(draft.familyCode, 'first_task_done', {}, { once: true });
    }
    const activeDays = new Set(
      draft.answerRecords.filter((r) => r.correct + r.wrong > 0).map((r) => r.date),
    ).size;
    if (activeDays >= 3) {
      void trackEvent(draft.familyCode, 'day3_retained', { active_days: activeDays }, { once: true });
    }
  }
}

// ---- Debounced cloud sync ----

function scheduleCloudSync() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void pushToCloud();
  }, SYNC_DEBOUNCE_MS);
}

async function pushToCloud(): Promise<void> {
  if (!currentState || isSyncing || currentState.familyCode === GUEST_FAMILY_CODE) return;
  isSyncing = true;

  try {
    const payload = JSON.parse(JSON.stringify(currentState)) as Record<string, unknown>;
    const { data, error } = await supabase.rpc('save_state', {
      p_code: currentState.familyCode,
      p_payload: payload,
      p_rev: currentRev,
      p_device: currentDevice,
    });

    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端写入失败';
      return;
    }

    cloudOk = true;
    cloudError = '';

    const result = extractRpc(data);

    // Success: new rev, no payload returned
    if (result.rev && result.rev > currentRev && !result.payload) {
      currentRev = result.rev;
      currentState.rev = currentRev;
      saveLocalCache(currentState);
      return;
    }

    // Conflict: server returned its rev and payload
    if (result.payload) {
      const remoteState = mergePayload(currentState.familyCode, result.payload);
      remoteState.rev = result.rev || currentRev;
      currentState = remoteState;
      currentRev = result.rev || currentRev;
      saveLocalCache(remoteState);
      conflictBanner = true;
      notifyListeners();
      if (conflictHandler) conflictHandler();
    }
  } catch {
    // Silent — will retry on next change
  } finally {
    isSyncing = false;
  }
}

// ---- Backups (parent page) ----

export interface BackupInfo {
  id: string;
  created_at: string;
  rev: number;
}

export async function listBackups(familyCode: string): Promise<BackupInfo[]> {
  try {
    const { data, error } = await supabase.rpc('list_backups', {
      p_code: familyCode,
    });

    if (error || !data) return [];
    const rows = data as Array<{ id: string; created_at: string; rev: number }>;
    if (!Array.isArray(rows)) return [];
    return rows;
  } catch {
    return [];
  }
}

export async function restoreBackup(familyCode: string, backupId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('restore_backup', {
      p_code: familyCode,
      p_backup_id: backupId,
    });

    if (error) return false;

    // Reload state from cloud via load_state
    const { data: loadData } = await supabase.rpc('load_state', {
      p_code: familyCode,
    });

    if (loadData) {
      const lr = extractRpc(loadData);
      if (lr.payload) {
        currentState = mergePayload(familyCode, lr.payload);
        currentRev = lr.rev || 0;
        currentState.rev = currentRev;
        saveLocalCache(currentState);
        notifyListeners();
      }
    }

    return true;
  } catch {
    return false;
  }
}

// ---- Snapshot (daily backup) ----

export async function snapshot(): Promise<void> {
  if (!currentState) return;
  try {
    const { error } = await supabase.rpc('snapshot', {
      p_code: currentState.familyCode,
    });
    if (!error) {
      currentState.lastBackupDate = new Date().toISOString().slice(0, 10);
      saveLocalCache(currentState);
    }
  } catch {
    // Silent
  }
}

// ---- Parent verification ----

export async function checkParent(familyCode: string, pin: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('check_parent', {
      p_code: familyCode,
      p_pin: pin,
    });

    if (error) return false;

    // check_parent may return boolean or { ok: boolean }
    if (typeof data === 'boolean') return data;
    const r = extractRpc(data);
    return r.ok === true;
  } catch {
    return false;
  }
}

// ---- Import old archive ----

export async function importOldArchive(
  familyCode: string,
  oldData: Record<string, unknown>,
): Promise<{ ok: boolean; error?: string }> {
  try {
    // Snapshot before import
    await supabase.rpc('snapshot', { p_code: familyCode });

    const def = createDefaultState(familyCode);
    const merged = { ...def, ...oldData, familyCode } as AppState;
    migrateRewardCatalog(merged);
    migrateAppState(merged);

    // Fix pets: ensure breed + id
    if (Array.isArray(merged.pets)) {
      const breeds: Array<'ragdoll' | 'british'> = ['ragdoll', 'british'];
      merged.pets = merged.pets.map((pet, i) => ({
        ...pet,
        id: pet.id || `pet_imported_${i}`,
        breed: breeds[i] || 'ragdoll',
        accessories: pet.accessories || { hat: null, clothes: null, item: null },
      }));
    } else {
      merged.pets = def.pets;
    }

    // 先拉一次云端最新 rev，防止本机 rev 落后导致 save_state 冲突
    let targetRev = currentRev;
    try {
      const { data: latestLoad } = await supabase.rpc('load_state', { p_code: familyCode });
      const latestR = extractRpc(latestLoad);
      if (typeof latestR.rev === 'number') {
        targetRev = latestR.rev;
      }
    } catch { /* ignore */ }

    const payload = JSON.parse(JSON.stringify(merged)) as Record<string, unknown>;
    const saveRes = await supabase.rpc('save_state', {
      p_code: familyCode,
      p_payload: payload,
      p_rev: targetRev,
      p_device: currentDevice,
    });
    let data = saveRes.data;
    const error = saveRes.error;

    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端未连接';
      return { ok: false, error: `云端写入失败：${cloudError}` };
    }

    let result = extractRpc(data);
    // 若仍有版本冲突，用云端返回的最新 rev 自动重试一次（以导入存档为准）
    if (result.ok === false && typeof result.rev === 'number') {
      const retry = await supabase.rpc('save_state', {
        p_code: familyCode,
        p_payload: payload,
        p_rev: result.rev,
        p_device: currentDevice,
      });
      if (retry.error) {
        return { ok: false, error: `云端重试失败：${retry.error.message}` };
      }
      data = retry.data;
      result = extractRpc(data);
    }

    if (result.payload || result.ok === false) {
      return { ok: false, error: `云端拒绝写入：${result.err || '版本冲突'}` };
    }

    cloudOk = true;
    cloudError = '';
    if (result.rev) {
      currentRev = result.rev;
      merged.rev = result.rev;
    }
    currentState = merged;
    saveLocalCache(merged);
    notifyListeners();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '导入异常' };
  }
}

export async function forceSyncNow(): Promise<{ ok: boolean; msg: string }> {
  const code = getStoredFamilyCode();
  if (!code || !currentState) return { ok: false, msg: '未登录或无本地数据' };
  try {
    const { data, error } = await supabase.rpc('load_state', { p_code: code });
    if (error) {
      cloudOk = false;
      cloudError = error.message || '云端连接失败';
      return { ok: false, msg: `云端连接失败：${cloudError}` };
    }
    const lr = extractRpc(data);
    const hasPayload = !!lr.payload && Object.keys(lr.payload).length > 0;
    const remoteRev = lr.rev || 0;

    if (hasPayload && remoteRev > currentRev) {
      const remote = mergePayload(code, lr.payload);
      remote.rev = remoteRev;
      currentState = remote;
      currentRev = remoteRev;
      saveLocalCache(remote);
      notifyListeners();
      cloudOk = true;
      cloudError = '';
      return { ok: true, msg: `已从云端拉取最新进度 (rev ${remoteRev})` };
    }

    if (!hasPayload || currentRev >= remoteRev) {
      const payload = JSON.parse(JSON.stringify(currentState)) as Record<string, unknown>;
      const { data: saveData, error: saveErr } = await supabase.rpc('save_state', {
        p_code: code,
        p_payload: payload,
        p_rev: remoteRev,
        p_device: currentDevice,
      });
      if (saveErr) {
        return { ok: false, msg: `推送云端失败：${saveErr.message}` };
      }
      const sr = extractRpc(saveData);
      if (sr.rev) {
        currentRev = sr.rev;
        currentState.rev = sr.rev;
        saveLocalCache(currentState);
        notifyListeners();
      }
      cloudOk = true;
      cloudError = '';
      return { ok: true, msg: `已同步到云端 (rev ${currentRev})` };
    }
    return { ok: true, msg: `已是最新 (rev ${currentRev})` };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : '同步失败' };
  }
}

// ---- Multi-family Auth & Child Profiles (v3) ----

export interface ChildProfile {
  id: string;
  family_code: string;
  child_name: string;
  grade: string;
  plan?: string;
  created_at?: string;
}

export function generateFamilyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function getParentUser(): Promise<{ id: string; email: string } | null> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email || '' };
  } catch {
    return null;
  }
}

export async function listChildProfiles(): Promise<ChildProfile[]> {
  try {
    const { data, error } = await supabase.rpc('ls_list_my_children');
    if (error) return [];
    const res = data as { ok?: boolean; children?: ChildProfile[] } | null;
    return res?.ok && Array.isArray(res.children) ? res.children : [];
  } catch {
    return [];
  }
}

export async function addChildProfile(
  childName: string,
  grade = '二年级',
  customFamilyCode?: string,
): Promise<{ ok: boolean; familyCode?: string; error?: string }> {
  const code = (customFamilyCode || generateFamilyCode()).toUpperCase();
  try {
    const { data, error } = await supabase.rpc('ls_add_child_profile', {
      p_family_code: code,
      p_child_name: childName.trim() || '小星星',
      p_grade: grade.trim() || '二年级',
    });
    if (error) return { ok: false, error: error.message };
    const res = data as { ok?: boolean; err?: string; family_code?: string } | null;
    if (!res?.ok) {
      const msg =
        res?.err === 'max_children_reached'
          ? '单个家长账号最多支持 3 个孩子档案'
          : res?.err === 'code_already_owned'
            ? '该家庭码已被其他家长绑定'
            : res?.err || '创建孩子档案失败';
      return { ok: false, error: msg };
    }
    return { ok: true, familyCode: res.family_code || code };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '网络异常' };
  }
}

export async function claimFamilyCode(
  familyCode: string,
  childName = '小星星',
): Promise<{ ok: boolean; familyCode?: string; error?: string }> {
  try {
    const { data, error } = await supabase.rpc('ls_claim_family_code', {
      p_family_code: familyCode.toUpperCase(),
      p_child_name: childName.trim() || '小星星',
    });
    if (error) return { ok: false, error: error.message };
    const res = data as { ok?: boolean; err?: string; family_code?: string } | null;
    if (!res?.ok) return { ok: false, error: res?.err || '绑定失败' };
    return { ok: true, familyCode: res.family_code || familyCode };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '网络异常' };
  }
}

export async function signUpParent(
  email: string,
  password: string,
  childName: string,
  grade = '二年级',
): Promise<{ ok: boolean; familyCode?: string; needEmailConfirm?: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) {
      return {
        ok: true,
        needEmailConfirm: true,
        error: '注册成功！请先前往邮箱点击确认链接，再回来登录即可自动创建孩子档案。',
      };
    }
    const added = await addChildProfile(childName, grade);
    if (!added.ok || !added.familyCode) {
      return { ok: false, error: added.error || '创建孩子档案失败' };
    }
    return { ok: true, familyCode: added.familyCode };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '注册失败' };
  }
}

export async function signInParent(
  email: string,
  password: string,
): Promise<{ ok: boolean; children?: ChildProfile[]; error?: string }> {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    const children = await listChildProfiles();
    return { ok: true, children };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '登录失败' };
  }
}

export async function signOutParent(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore offline signout error
  }
  localStorage.removeItem(CODE_KEY);
}

/**
 * COPPA parent-initiated full data deletion:
 * 1) Overwrites cloud family payload with an empty reset tombstone (if signed in & non-guest).
 * 2) Signs out the parent Supabase Auth session.
 * 3) Purges all localStorage caches and resets in-memory state.
 */
export async function deleteAllFamilyData(familyCode: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (familyCode && !isGuestMode(familyCode)) {
      const emptyState = createDefaultState(familyCode);
      emptyState.childName = 'Deleted';
      emptyState.voiceNotes = [];
      emptyState.journals = [];
      emptyState.answerRecords = [];
      emptyState.itemLog = {};
      await supabase.rpc('save_state', {
        p_code: familyCode,
        p_payload: emptyState,
        p_rev: currentRev + 1,
        p_device: currentDevice || getDeviceId(),
      });
    }
  } catch {
    // Proceed with local purge even if offline so parent deletion is never blocked
  }

  try {
    await supabase.auth.signOut();
  } catch {
    // ignore offline signout error
  }

  const { purgeLocalChildData } = await import('@/lib/coppa');
  await purgeLocalChildData();
  currentState = null;
  currentRev = 0;
  return { ok: true };
}

