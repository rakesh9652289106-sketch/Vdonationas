'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { isSuperAdminUser } from './rbac';
import { supabase } from './supabase';

export const GOPURAM_EXPLORER_KEY = 'vdonations_feature_show_gopuram_explorer';
export const LEADERBOARD_KEY = 'vdonations_feature_show_leaderboard';
export const AARTI_THALI_KEY = 'vdonations_feature_show_aarti_thali';
export const DARSHAN_PORTAL_KEY = 'vdonations_feature_show_darshan_portal';
export const DEVA_AI_KEY = 'vdonations_feature_show_deva_ai';
export const FEATURE_FLAGS_EVENT = 'vdonations_feature_flags_updated';

export type PlatformFeatureFlags = {
  showGopuramExplorer: boolean;
  showLeaderboard: boolean;
  showAartiThali: boolean;
  showDarshanPortal: boolean;
  showDevaAI: boolean;
};

type FlagColumn =
  | 'show_gopuram_explorer'
  | 'show_leaderboard'
  | 'show_aarti_thali'
  | 'show_darshan_portal'
  | 'show_deva_ai';

const KEY_BY_COLUMN: Record<FlagColumn, string> = {
  show_gopuram_explorer: GOPURAM_EXPLORER_KEY,
  show_leaderboard: LEADERBOARD_KEY,
  show_aarti_thali: AARTI_THALI_KEY,
  show_darshan_portal: DARSHAN_PORTAL_KEY,
  show_deva_ai: DEVA_AI_KEY,
};

const DETAIL_BY_COLUMN: Record<FlagColumn, keyof PlatformFeatureFlags> = {
  show_gopuram_explorer: 'showGopuramExplorer',
  show_leaderboard: 'showLeaderboard',
  show_aarti_thali: 'showAartiThali',
  show_darshan_portal: 'showDarshanPortal',
  show_deva_ai: 'showDevaAI',
};

function readLocalFlag(key: string): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(key);
  if (stored === null) return true; // Default visible
  return stored === 'true';
}

function writeLocalFlag(key: string, visible: boolean, detailKey: keyof PlatformFeatureFlags): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, visible ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent(FEATURE_FLAGS_EVENT, {
      detail: { [detailKey]: visible },
    })
  );
}

// One-time shared fetch + Realtime sync against Supabase public.platform_settings
let remoteSyncInitialized = false;

function initRemoteFeatureFlagsSync(): void {
  if (typeof window === 'undefined' || remoteSyncInitialized) return;
  remoteSyncInitialized = true;

  const applyRow = (row: Partial<Record<FlagColumn, boolean>> | null | undefined) => {
    if (!row) return;
    (Object.keys(KEY_BY_COLUMN) as FlagColumn[]).forEach((col) => {
      if (typeof row[col] === 'boolean') {
        writeLocalFlag(KEY_BY_COLUMN[col], row[col] as boolean, DETAIL_BY_COLUMN[col]);
      }
    });
  };

  // Initial pull from Supabase (gracefully ignored if migration not yet applied)
  Promise.resolve(
    supabase
      .from('platform_settings')
      .select('show_gopuram_explorer, show_leaderboard, show_aarti_thali, show_darshan_portal, show_deva_ai')
      .eq('id', 1)
      .maybeSingle()
  )
    .then(({ data, error }) => {
      if (!error && data) {
        applyRow(data);
      }
    })
    .catch(() => {
      // Migration not applied yet — stay on localStorage fallback
    });

  // Subscribe to realtime updates when Super Admin flips a toggle
  try {
    supabase
      .channel('platform_settings_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'platform_settings', filter: 'id=eq.1' },
        (payload: any) => {
          applyRow(payload?.new);
        }
      )
      .subscribe();
  } catch {
    // Ignore if realtime unavailable
  }
}

async function persistRemoteFlag(column: FlagColumn, visible: boolean): Promise<void> {
  try {
    const { error } = await supabase
      .from('platform_settings')
      .update({ [column]: visible })
      .eq('id', 1);
    if (error) {
      console.warn(`[platform_settings] Could not sync ${column}:`, error.message);
    }
  } catch {
    // Offline / migration pending — localStorage state remains active
  }
}

export function getGopuramExplorerVisibility(): boolean {
  return readLocalFlag(GOPURAM_EXPLORER_KEY);
}
export function setGopuramExplorerVisibility(visible: boolean): void {
  writeLocalFlag(GOPURAM_EXPLORER_KEY, visible, 'showGopuramExplorer');
  void persistRemoteFlag('show_gopuram_explorer', visible);
}

export function getLeaderboardVisibility(): boolean {
  return readLocalFlag(LEADERBOARD_KEY);
}
export function setLeaderboardVisibility(visible: boolean): void {
  writeLocalFlag(LEADERBOARD_KEY, visible, 'showLeaderboard');
  void persistRemoteFlag('show_leaderboard', visible);
}

export function getAartiThaliVisibility(): boolean {
  return readLocalFlag(AARTI_THALI_KEY);
}
export function setAartiThaliVisibility(visible: boolean): void {
  writeLocalFlag(AARTI_THALI_KEY, visible, 'showAartiThali');
  void persistRemoteFlag('show_aarti_thali', visible);
}

export function getDarshanPortalVisibility(): boolean {
  return readLocalFlag(DARSHAN_PORTAL_KEY);
}
export function setDarshanPortalVisibility(visible: boolean): void {
  writeLocalFlag(DARSHAN_PORTAL_KEY, visible, 'showDarshanPortal');
  void persistRemoteFlag('show_darshan_portal', visible);
}

export function getDevaAIVisibility(): boolean {
  return readLocalFlag(DEVA_AI_KEY);
}
export function setDevaAIVisibility(visible: boolean): void {
  writeLocalFlag(DEVA_AI_KEY, visible, 'showDevaAI');
  void persistRemoteFlag('show_deva_ai', visible);
}

export function checkIsSuperAdmin(user?: any, activeRole?: string): boolean {
  if (activeRole === 'SUPER_ADMIN') return true;
  if (user?.role === 'SUPER_ADMIN') return true;
  if (isSuperAdminUser(user?.mobile, user?.email)) return true;
  if (typeof window !== 'undefined') {
    const storedRole = localStorage.getItem('vdonations_active_role');
    if (storedRole === 'SUPER_ADMIN') return true;
    try {
      const sessionRaw = localStorage.getItem('vdonations_user_session');
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (session?.role === 'SUPER_ADMIN' || isSuperAdminUser(session?.mobile, session?.email)) {
          return true;
        }
      }
    } catch {}
  }
  return false;
}

function useSyncedFlag(
  detailKey: keyof PlatformFeatureFlags,
  getter: () => boolean,
  setter: (visible: boolean) => void
) {
  const { user, activeRole } = useAuth();
  // Always start with SSR-safe defaults to prevent React #418 hydration mismatches,
  // then sync immediately from localStorage & Supabase inside useEffect.
  const [isVisible, setIsVisibleState] = useState<boolean>(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);

  useEffect(() => {
    initRemoteFeatureFlagsSync();
    setIsVisibleState(getter());
    setIsSuperAdmin(checkIsSuperAdmin(user, activeRole));

    const handleUpdate = (e: any) => {
      if (e.detail?.[detailKey] !== undefined) {
        setIsVisibleState(e.detail[detailKey]);
      } else {
        setIsVisibleState(getter());
      }
    };

    window.addEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, activeRole, detailKey, getter]);

  const setVisibility = (visible: boolean) => {
    setter(visible);
    setIsVisibleState(visible);
  };

  return {
    isVisible,
    isSuperAdmin,
    setVisibility,
  };
}

export function useGopuramExplorerVisibility() {
  return useSyncedFlag('showGopuramExplorer', getGopuramExplorerVisibility, setGopuramExplorerVisibility);
}

export function useLeaderboardVisibility() {
  return useSyncedFlag('showLeaderboard', getLeaderboardVisibility, setLeaderboardVisibility);
}

export function useAartiThaliVisibility() {
  return useSyncedFlag('showAartiThali', getAartiThaliVisibility, setAartiThaliVisibility);
}

export function useDarshanPortalVisibility() {
  return useSyncedFlag('showDarshanPortal', getDarshanPortalVisibility, setDarshanPortalVisibility);
}

export function useDevaAIVisibility() {
  return useSyncedFlag('showDevaAI', getDevaAIVisibility, setDevaAIVisibility);
}
