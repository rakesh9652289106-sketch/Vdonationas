'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { MOCK_USERS, MOCK_TEMPLES } from '@/lib/mock-data';
import { templeService } from '@/lib/supabase-service';
import { supabase } from '@/lib/supabase';
import { Temple, User } from '@/lib/types';
import { Plus, Flame, Search, Building2, X, ShieldCheck, Users } from 'lucide-react';
import { useLanguage } from '@/lib/language-context';
import { DevotionalSelect } from '@/components/ui/DevotionalSelect';

const ROLE_ORDER: Record<string, number> = {
  SUPER_ADMIN: 0,
  TEMPLE_ADMIN: 1,
  FINANCE_ADMIN: 2,
  DEVOTEE: 3,
};

export default function SuperAdminUsersPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ADMINS' | 'DEVOTEES'>('ADMINS');
  const [temples, setTemples] = useState<Temple[]>(MOCK_TEMPLES);
  const [admins, setAdmins] = useState<User[]>(() =>
    MOCK_USERS.filter((u) => u.id !== 'usr-devotee-1' && u.role !== 'DEVOTEE').map((u) => {
      if (u.role === 'TEMPLE_ADMIN' || u.role === 'FINANCE_ADMIN') {
        const defaultTemple =
          MOCK_TEMPLES.find((tpl) => tpl.id === u.templeId) || MOCK_TEMPLES[0];
        return {
          ...u,
          templeId: u.templeId || defaultTemple.id,
          templeCode: u.templeCode || defaultTemple.code,
          templeName: u.templeName || defaultTemple.name,
        };
      }
      return u;
    })
  );
  const [devotees, setDevotees] = useState<User[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'TEMPLE_ADMIN' | 'FINANCE_ADMIN'>('TEMPLE_ADMIN');
  const [selectedTempleId, setSelectedTempleId] = useState<string>(MOCK_TEMPLES[0]?.id || '');

  useEffect(() => {
    let active = true;

    templeService
      .getAllTemples({ includeHidden: true })
      .then((list) => {
        if (!active || !list || list.length === 0) return;
        setTemples(list);
        setSelectedTempleId((prev) =>
          list.some((tpl) => tpl.id === prev) ? prev : list[0].id
        );

        setAdmins((prevUsers) => {
          const updated: User[] = prevUsers.map((u) => {
            if (u.role === 'TEMPLE_ADMIN' || u.role === 'FINANCE_ADMIN') {
              const matched =
                list.find((tpl) => tpl.id === u.templeId) ||
                list.find((tpl) => tpl.code === u.templeCode) ||
                list[0];
              if (matched) {
                return {
                  ...u,
                  templeId: matched.id,
                  templeCode: matched.code,
                  templeName: matched.name,
                };
              }
            }
            return u;
          });

          // Ensure every live temple has both Temple Admin & Finance Admin right beside each other
          list.forEach((tpl) => {
            const hasTempleAdmin = updated.some(
              (u) => u.role === 'TEMPLE_ADMIN' && (u.templeId === tpl.id || u.templeCode === tpl.code)
            );
            const hasFinanceAdmin = updated.some(
              (u) => u.role === 'FINANCE_ADMIN' && (u.templeId === tpl.id || u.templeCode === tpl.code)
            );
            const codeSlug = (tpl.code || tpl.id).toLowerCase().replace(/[^a-z0-9]/g, '');

            if (!hasTempleAdmin) {
              updated.push({
                id: `tpl-mgr-${tpl.id}`,
                fullName: tpl.managerName || `${tpl.city || tpl.name} Temple Manager`,
                email: tpl.contactEmail || `admin.${codeSlug}@vasavimatha.org`,
                mobile: tpl.managerPhone || tpl.contactPhone || '-',
                role: 'TEMPLE_ADMIN',
                templeId: tpl.id,
                templeCode: tpl.code,
                templeName: tpl.name,
                isTwoFactorAuth: true,
                language: 'en',
              });
            }

            if (!hasFinanceAdmin) {
              updated.push({
                id: `tpl-fin-${tpl.id}`,
                fullName: tpl.financeAdminName || `${tpl.city || tpl.name} Finance Officer`,
                email: `finance.${codeSlug}@vasavimatha.org`,
                mobile: tpl.financeAdminPhone || '-',
                role: 'FINANCE_ADMIN',
                templeId: tpl.id,
                templeCode: tpl.code,
                templeName: tpl.name,
                isTwoFactorAuth: true,
                language: 'en',
              });
            }
          });

          return updated;
        });
      })
      .catch(() => {
        // Keep MOCK_TEMPLES fallback
      });

    // Load real registered devotees from Supabase profiles (excludes mock Radha Krishna)
    supabase
      .from('profiles')
      .select('id, full_name, email, mobile, role, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const realDevotees: User[] = data
          .filter(
            (p: any) =>
              (p.role || 'DEVOTEE').toUpperCase() === 'DEVOTEE' &&
              p.email?.toLowerCase() !== 'devotee@gmail.com'
          )
          .map((p: any) => ({
            id: p.id,
            fullName: p.full_name || 'Devotee',
            email: p.email || '-',
            mobile: p.mobile || '-',
            role: 'DEVOTEE' as const,
            isTwoFactorAuth: false,
            language: 'en' as const,
          }));
        setDevotees(realDevotees);
      });

    return () => {
      active = false;
    };
  }, []);

  const orderedAdmins = useMemo(() => {
    const templeOrderMap = new Map<string, number>();
    temples.forEach((tpl, idx) => {
      templeOrderMap.set(tpl.id, idx);
      templeOrderMap.set(tpl.code, idx);
    });

    return [...admins].sort((a, b) => {
      if (a.role === 'SUPER_ADMIN' && b.role !== 'SUPER_ADMIN') return -1;
      if (b.role === 'SUPER_ADMIN' && a.role !== 'SUPER_ADMIN') return 1;

      const aIsScoped = a.role === 'TEMPLE_ADMIN' || a.role === 'FINANCE_ADMIN';
      const bIsScoped = b.role === 'TEMPLE_ADMIN' || b.role === 'FINANCE_ADMIN';

      if (aIsScoped && bIsScoped) {
        const aTplKey = a.templeId || a.templeCode || '';
        const bTplKey = b.templeId || b.templeCode || '';
        const aTplOrder = templeOrderMap.get(aTplKey) ?? 999;
        const bTplOrder = templeOrderMap.get(bTplKey) ?? 999;
        if (aTplOrder !== bTplOrder) return aTplOrder - bTplOrder;
        if ((a.templeName || '') !== (b.templeName || '')) {
          return (a.templeName || '').localeCompare(b.templeName || '');
        }
        return (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99);
      }

      if (aIsScoped && !bIsScoped) return -1;
      if (!aIsScoped && bIsScoped) return 1;

      return (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99);
    });
  }, [admins, temples]);

  const visibleList = activeTab === 'ADMINS' ? orderedAdmins : devotees;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visibleList;
    return visibleList.filter((u) =>
      [u.fullName, u.email, u.mobile, u.role, u.templeName, u.templeCode]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [visibleList, searchQuery]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    const assignedTemple =
      role === 'TEMPLE_ADMIN' || role === 'FINANCE_ADMIN'
        ? temples.find((tpl) => tpl.id === selectedTempleId)
        : undefined;

    const newUser: User = {
      id: `usr-${Date.now()}`,
      email: email.trim(),
      fullName: name.trim(),
      mobile: '+91 9988776655',
      role,
      templeId: assignedTemple?.id,
      templeCode: assignedTemple?.code,
      templeName: assignedTemple?.name,
      isTwoFactorAuth: true,
      language: 'en',
    };

    setAdmins((prev) => [...prev, newUser]);
    setActiveTab('ADMINS');
    setName('');
    setEmail('');
    setShowModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-sans">
      {/* 3D DEVOTIONAL HEADER BANNER */}
      <div className="bg-gradient-to-r from-stone-900 via-devotional-maroon-dark to-stone-950 text-white p-8 rounded-3xl shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-2 border-devotional-gold/60 relative overflow-hidden diya-glow-pulse">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase border border-amber-400/30">
            <Flame className="w-3.5 h-3.5 text-devotional-saffron animate-pulse" /> {t('sidebarUserMatrix')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-amber-300">
            {t('sidebarUserMatrix')}
          </h1>
          <p className="text-amber-100/80 text-xs">
            Administrators grouped strictly by temple (Temple Admin &amp; Finance Admin together) • Separate Devotees Directory
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-devotional-saffron via-amber-400 to-amber-500 text-stone-950 font-serif font-bold text-xs shadow-gold hover:scale-105 transition-transform flex items-center gap-1.5 border border-amber-300 shrink-0 relative z-10 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-devotional-maroon" /> Create Administrator
        </button>
      </div>

      {/* TABS: ADMINISTRATORS vs DEVOTEES */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('ADMINS')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${activeTab === 'ADMINS'
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 border-amber-300 shadow-gold'
            : 'bg-stone-950 text-stone-300 border-stone-800 hover:border-amber-400/50'
            }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Administrators ({orderedAdmins.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('DEVOTEES')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${activeTab === 'DEVOTEES'
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 border-amber-300 shadow-gold'
            : 'bg-stone-950 text-stone-300 border-stone-800 hover:border-amber-400/50'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>Devotees ({devotees.length})</span>
        </button>
      </div>

      {/* SEARCH BAR + TABLE */}
      <div className="bg-stone-950 rounded-3xl border-2 border-devotional-gold/40 p-6 shadow-2xl space-y-5 hover:border-amber-400/70 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'ADMINS'
                  ? 'Search by admin name, email, role, or temple...'
                  : 'Search devotees by name, email, or mobile...'
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-xs text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-amber-300 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="text-xs text-stone-400">
            Showing <strong className="text-amber-300">{filteredUsers.length}</strong> of{' '}
            <strong className="text-stone-200">{visibleList.length}</strong>{' '}
            {activeTab === 'ADMINS' ? 'administrators' : 'devotees'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-900 text-stone-400 uppercase font-bold border-b border-stone-800">
              <tr>
                <th className="p-3.5">User Name</th>
                <th className="p-3.5">Email Address</th>
                <th className="p-3.5">Mobile</th>
                <th className="p-3.5">Assigned Role</th>
                {activeTab === 'ADMINS' && <th className="p-3.5">Assigned Temple</th>}
                <th className="p-3.5">2FA Security</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === 'ADMINS' ? 6 : 5}
                    className="p-8 text-center text-stone-400 text-xs"
                  >
                    {searchQuery
                      ? `No ${activeTab === 'ADMINS' ? 'administrators' : 'devotees'} matched "${searchQuery}".`
                      : `No registered ${activeTab === 'ADMINS' ? 'administrators' : 'devotees'} found yet.`}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, idx) => {
                  const prev = filteredUsers[idx - 1];
                  const isNewTempleGroup =
                    activeTab === 'ADMINS' &&
                    prev &&
                    (u.role === 'TEMPLE_ADMIN' || u.role === 'FINANCE_ADMIN') &&
                    (u.templeCode || u.templeId) !== (prev.templeCode || prev.templeId);

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-stone-900/70 transition-colors ${isNewTempleGroup ? 'border-t-2 border-t-amber-500/40' : ''
                        }`}
                    >
                      <td className="p-3.5 font-serif font-bold text-stone-100 whitespace-nowrap">
                        {u.fullName}
                      </td>
                      <td className="p-3.5 text-stone-300 whitespace-nowrap">{u.email}</td>
                      <td className="p-3.5 text-stone-400 font-mono whitespace-nowrap">
                        {u.mobile || '-'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold border ${u.role === 'SUPER_ADMIN'
                            ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                            : u.role === 'TEMPLE_ADMIN'
                              ? 'bg-orange-950/90 text-orange-300 border-orange-400/40'
                              : u.role === 'FINANCE_ADMIN'
                                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-400/40'
                                : 'bg-stone-800 text-stone-300 border-stone-600/50'
                            }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      {activeTab === 'ADMINS' && (
                        <td className="p-3.5">
                          {u.role === 'SUPER_ADMIN' ? (
                            <span className="text-[11px] text-amber-300 font-semibold">
                              All Temples (Global)
                            </span>
                          ) : u.templeName ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 font-semibold text-stone-100">
                                <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <span>{u.templeName}</span>
                              </span>
                              {u.templeCode && (
                                <span className="block font-mono text-[10px] text-amber-300/80">
                                  {u.templeCode}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-stone-500">—</span>
                          )}
                        </td>
                      )}
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold border ${u.isTwoFactorAuth
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-400/40'
                            : 'bg-stone-800 text-stone-400 border-stone-600/50'
                            }`}
                        >
                          {u.isTwoFactorAuth ? '2FA ENABLED' : 'DISABLED'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE NEW ADMINISTRATOR MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-stone-950 border-2 border-devotional-gold/60 w-full max-w-md rounded-3xl p-6 space-y-5 shadow-2xl text-stone-100">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif font-bold text-xl text-amber-300">
                  Create New Administrator
                </h3>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Assign role and temple access scope
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Balaji Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-700 bg-stone-900 text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@templesaas.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-700 bg-stone-900 text-stone-100 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  Role Assignment
                </label>
                <DevotionalSelect
                  value={role}
                  onChange={(val) =>
                    setRole(val as 'TEMPLE_ADMIN' | 'FINANCE_ADMIN')
                  }
                  options={[
                    {
                      value: 'TEMPLE_ADMIN',
                      label: 'Temple Administrator',
                      sublabel: 'Manages temple sevas, categories & requests',
                      badge: 'T',
                    },
                    {
                      value: 'FINANCE_ADMIN',
                      label: 'Finance Administrator',
                      sublabel: 'Manages temple collections & accounts',
                      badge: 'F',
                    },
                  ]}
                  placeholder="Select role..."
                  searchPlaceholder="Search roles..."
                  showSparkle={false}
                  buttonClassName="rounded-xl border-stone-700 bg-stone-900 text-stone-100 py-2.5 px-3.5 text-xs font-semibold hover:border-amber-400"
                />
              </div>

              {(role === 'TEMPLE_ADMIN' || role === 'FINANCE_ADMIN') && (
                <div>
                  <label className="block font-bold text-stone-300 mb-1">
                    Assign Temple *
                  </label>
                  <DevotionalSelect
                    value={selectedTempleId}
                    onChange={setSelectedTempleId}
                    options={temples.map((tpl) => ({
                      value: tpl.id,
                      label: tpl.name,
                      sublabel: `${tpl.code} • ${tpl.city}, ${tpl.state}`,
                      badge: (tpl.name || 'T').charAt(0).toUpperCase(),
                    }))}
                    placeholder="Select an existing temple..."
                    searchPlaceholder="Search temples by name, code, or city..."
                    footerText="temples"
                    buttonClassName="rounded-xl border-stone-700 bg-stone-900 text-stone-100 py-2.5 px-3.5 text-xs font-semibold hover:border-amber-400"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-devotional-saffron via-amber-400 to-amber-500 text-stone-950 font-bold shadow-gold hover:brightness-110 cursor-pointer"
                >
                  Create &amp; Assign Scope
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
