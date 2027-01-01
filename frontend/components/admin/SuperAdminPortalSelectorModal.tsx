'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Coins,
  ExternalLink,
  EyeOff,
  Loader2,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { templeService } from '@/lib/supabase-service';
import { Temple } from '@/lib/types';

export type AdminDirectoryMode = 'TEMPLE_ADMIN' | 'FINANCE_ADMIN';

interface SuperAdminPortalSelectorModalProps {
  isOpen: boolean;
  initialMode: AdminDirectoryMode;
  onClose: () => void;
  onOpenTemple: (temple: Temple, mode: AdminDirectoryMode) => void;
}

export default function SuperAdminPortalSelectorModal({
  isOpen,
  initialMode,
  onClose,
  onOpenTemple,
}: SuperAdminPortalSelectorModalProps) {
  const [mode, setMode] = useState<AdminDirectoryMode>(initialMode);
  const [temples, setTemples] = useState<Temple[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setError(null);

    templeService
      .getAllTemples({ includeHidden: true })
      .then((data) => {
        if (!active) return;
        setTemples(data || []);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Unable to load temple admin directory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredTemples = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return temples;
    return temples.filter((temple) => {
      const adminName = mode === 'TEMPLE_ADMIN' ? temple.managerName : temple.financeAdminName;
      const adminPhone = mode === 'TEMPLE_ADMIN' ? temple.managerPhone : temple.financeAdminPhone;
      return [
        temple.name,
        temple.code,
        temple.city,
        temple.state,
        adminName,
        adminPhone,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [temples, search, mode]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Select Temple Admin or Finance Dashboard"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-3xl bg-[#1a070b] border border-[#d4af37]/50 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-stone-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#d4af37]/25 bg-gradient-to-r from-[#2c0910] via-[#1f060a] to-[#120406] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Super Admin Portal Directory</span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-bold text-[#ffe89e]">
              {mode === 'TEMPLE_ADMIN'
                ? 'Select Temple Admin Dashboard'
                : 'Select Financial Admin Dashboard'}
            </h2>
            <p className="text-xs text-amber-100/70">
              Choose a temple below and click <span className="font-semibold text-amber-300">Open</span> to inspect its dedicated portal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-amber-200/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close portal selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher & Search */}
        <div className="px-6 py-4 border-b border-stone-800/80 bg-[#140508] flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="inline-flex rounded-2xl bg-black/40 border border-[#d4af37]/25 p-1 shrink-0">
            <button
              type="button"
              onClick={() => setMode('TEMPLE_ADMIN')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mode === 'TEMPLE_ADMIN'
                  ? 'bg-gradient-to-r from-[#ffe494] to-[#d4af37] text-[#240a0c] shadow-sm'
                  : 'text-amber-100/75 hover:text-amber-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Temple Admins</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('FINANCE_ADMIN')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mode === 'FINANCE_ADMIN'
                  ? 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-stone-950 shadow-sm'
                  : 'text-amber-100/75 hover:text-amber-200'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Finance Admins</span>
            </button>
          </div>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-amber-300/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search temple, code, city, or ${mode === 'TEMPLE_ADMIN' ? 'manager' : 'finance officer'}...`}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-[#d4af37]/25 text-xs text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/60"
            />
          </div>
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-amber-200/80">
              <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
              <p className="text-xs font-medium">Loading temple and admin accounts...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs text-center">
              {error}
            </div>
          ) : filteredTemples.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs">
              No matching temples found.
            </div>
          ) : (
            filteredTemples.map((temple) => {
              const isHidden = temple.isActive === false;
              const adminName =
                mode === 'TEMPLE_ADMIN'
                  ? temple.managerName || 'Unassigned Manager'
                  : temple.financeAdminName || 'Unassigned Finance Officer';
              const adminPhone =
                mode === 'TEMPLE_ADMIN' ? temple.managerPhone : temple.financeAdminPhone;
              const secondaryLabel =
                mode === 'TEMPLE_ADMIN' ? 'Finance Officer' : 'Temple Manager';
              const secondaryName =
                mode === 'TEMPLE_ADMIN'
                  ? temple.financeAdminName || 'Not assigned'
                  : temple.managerName || 'Not assigned';

              return (
                <div
                  key={temple.id}
                  className="p-4 rounded-2xl bg-[#240b10]/80 border border-[#d4af37]/20 hover:border-[#d4af37]/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-serif font-bold text-[#ffe89e] truncate">
                        {temple.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                        {temple.code}
                      </span>
                      {isHidden ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-800 text-stone-300 border border-stone-600">
                          <EyeOff className="w-2.5 h-2.5" /> Hidden
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Live
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-amber-400/80 shrink-0" />
                        <span>
                          {temple.city}, {temple.state}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-100 font-medium">
                        <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>
                          {mode === 'TEMPLE_ADMIN' ? 'Temple Admin' : 'Finance Admin'}:{' '}
                          <strong className="text-white">{adminName}</strong>
                        </span>
                      </span>
                      {adminPhone && (
                        <span className="inline-flex items-center gap-1 text-stone-300">
                          <Phone className="w-3 h-3 text-amber-300/70 shrink-0" />
                          <span>{adminPhone}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-stone-400">
                      {secondaryLabel}: {secondaryName}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTemple(temple, mode)}
                    className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-sm hover:scale-[1.02] ${
                      mode === 'TEMPLE_ADMIN'
                        ? 'bg-gradient-to-r from-[#ffe494] via-[#f7d885] to-[#d4af37] text-[#240a0c]'
                        : 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-stone-950'
                    }`}
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-800/80 bg-[#120406] flex items-center justify-between text-[11px] text-stone-400">
          <span>
            Showing <strong className="text-amber-200">{filteredTemples.length}</strong> of{' '}
            <strong className="text-amber-200">{temples.length}</strong> registered temples
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
