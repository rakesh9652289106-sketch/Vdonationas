'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { isSuperAdminUser } from './rbac';

export const GOPURAM_EXPLORER_KEY = 'vdonations_feature_show_gopuram_explorer';
export const LEADERBOARD_KEY = 'vdonations_feature_show_leaderboard';
export const AARTI_THALI_KEY = 'vdonations_feature_show_aarti_thali';
export const DARSHAN_PORTAL_KEY = 'vdonations_feature_show_darshan_portal';
export const FEATURE_FLAGS_EVENT = 'vdonations_feature_flags_updated';

export function getGopuramExplorerVisibility(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(GOPURAM_EXPLORER_KEY);
  if (stored === null) return true; // Default to visible
  return stored === 'true';
}

export function setGopuramExplorerVisibility(visible: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(GOPURAM_EXPLORER_KEY, visible ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent(FEATURE_FLAGS_EVENT, {
      detail: { showGopuramExplorer: visible },
    })
  );
}

export function getLeaderboardVisibility(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(LEADERBOARD_KEY);
  if (stored === null) return true; // Default to visible
  return stored === 'true';
}

export function setLeaderboardVisibility(visible: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LEADERBOARD_KEY, visible ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent(FEATURE_FLAGS_EVENT, {
      detail: { showLeaderboard: visible },
    })
  );
}

export function getAartiThaliVisibility(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(AARTI_THALI_KEY);
  if (stored === null) return true; // Default to visible
  return stored === 'true';
}

export function setAartiThaliVisibility(visible: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AARTI_THALI_KEY, visible ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent(FEATURE_FLAGS_EVENT, {
      detail: { showAartiThali: visible },
    })
  );
}

export function getDarshanPortalVisibility(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = localStorage.getItem(DARSHAN_PORTAL_KEY);
  if (stored === null) return true; // Default to visible
  return stored === 'true';
}

export function setDarshanPortalVisibility(visible: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DARSHAN_PORTAL_KEY, visible ? 'true' : 'false');
  window.dispatchEvent(
    new CustomEvent(FEATURE_FLAGS_EVENT, {
      detail: { showDarshanPortal: visible },
    })
  );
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

export function useGopuramExplorerVisibility() {
  const { user, activeRole } = useAuth();
  const [isVisible, setIsVisibleState] = useState<boolean>(() => getGopuramExplorerVisibility());
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => checkIsSuperAdmin(user, activeRole));

  useEffect(() => {
    setIsVisibleState(getGopuramExplorerVisibility());
    setIsSuperAdmin(checkIsSuperAdmin(user, activeRole));

    const handleUpdate = (e: any) => {
      if (e.detail?.showGopuramExplorer !== undefined) {
        setIsVisibleState(e.detail.showGopuramExplorer);
      } else {
        setIsVisibleState(getGopuramExplorerVisibility());
      }
    };

    window.addEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, activeRole]);

  const setVisibility = (visible: boolean) => {
    setGopuramExplorerVisibility(visible);
    setIsVisibleState(visible);
  };

  return {
    isVisible,
    isSuperAdmin,
    setVisibility,
  };
}

export function useLeaderboardVisibility() {
  const { user, activeRole } = useAuth();
  const [isVisible, setIsVisibleState] = useState<boolean>(() => getLeaderboardVisibility());
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => checkIsSuperAdmin(user, activeRole));

  useEffect(() => {
    setIsVisibleState(getLeaderboardVisibility());
    setIsSuperAdmin(checkIsSuperAdmin(user, activeRole));

    const handleUpdate = (e: any) => {
      if (e.detail?.showLeaderboard !== undefined) {
        setIsVisibleState(e.detail.showLeaderboard);
      } else {
        setIsVisibleState(getLeaderboardVisibility());
      }
    };

    window.addEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, activeRole]);

  const setVisibility = (visible: boolean) => {
    setLeaderboardVisibility(visible);
    setIsVisibleState(visible);
  };

  return {
    isVisible,
    isSuperAdmin,
    setVisibility,
  };
}

export function useAartiThaliVisibility() {
  const { user, activeRole } = useAuth();
  const [isVisible, setIsVisibleState] = useState<boolean>(() => getAartiThaliVisibility());
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => checkIsSuperAdmin(user, activeRole));

  useEffect(() => {
    setIsVisibleState(getAartiThaliVisibility());
    setIsSuperAdmin(checkIsSuperAdmin(user, activeRole));

    const handleUpdate = (e: any) => {
      if (e.detail?.showAartiThali !== undefined) {
        setIsVisibleState(e.detail.showAartiThali);
      } else {
        setIsVisibleState(getAartiThaliVisibility());
      }
    };

    window.addEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, activeRole]);

  const setVisibility = (visible: boolean) => {
    setAartiThaliVisibility(visible);
    setIsVisibleState(visible);
  };

  return {
    isVisible,
    isSuperAdmin,
    setVisibility,
  };
}

export function useDarshanPortalVisibility() {
  const { user, activeRole } = useAuth();
  const [isVisible, setIsVisibleState] = useState<boolean>(() => getDarshanPortalVisibility());
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => checkIsSuperAdmin(user, activeRole));

  useEffect(() => {
    setIsVisibleState(getDarshanPortalVisibility());
    setIsSuperAdmin(checkIsSuperAdmin(user, activeRole));

    const handleUpdate = (e: any) => {
      if (e.detail?.showDarshanPortal !== undefined) {
        setIsVisibleState(e.detail.showDarshanPortal);
      } else {
        setIsVisibleState(getDarshanPortalVisibility());
      }
    };

    window.addEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(FEATURE_FLAGS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [user, activeRole]);

  const setVisibility = (visible: boolean) => {
    setDarshanPortalVisibility(visible);
    setIsVisibleState(visible);
  };

  return {
    isVisible,
    isSuperAdmin,
    setVisibility,
  };
}
