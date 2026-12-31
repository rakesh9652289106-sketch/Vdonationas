'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Globe,
  MapPin,
  Calendar,
  Crown,
  Flame,
  ArrowRight,
  ChevronDown,
  X,
  Search,
  CheckCircle2,
  EyeOff,
} from 'lucide-react';
import { useLeaderboardVisibility } from '@/lib/feature-flags';
import {
  LEADERBOARD_DATA,
  LEADERBOARD_MONTHS,
  LeaderboardEntry,
  LeaderboardRegion,
  formatINR,
} from '@/lib/leaderboard-data';
import { INDIA_STATES, MAIN_COUNTRIES } from '@/lib/locations';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

const OTHER_COUNTRIES = MAIN_COUNTRIES.filter((c) => c !== 'India');

export default function DevoteeLeaderboardPage() {
  const { user } = useAuth();
  const { isVisible: leaderboardVisible, isSuperAdmin } = useLeaderboardVisibility();
  const [activeRegion, setActiveRegion] = useState<LeaderboardRegion>('INDIA');
  const [selectedMonth, setSelectedMonth] = useState<string>(LEADERBOARD_MONTHS[0].value);
  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [stateSearch, setStateSearch] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [userCountry, setUserCountry] = useState<string>('');
  const [userState, setUserState] = useState<string>('');
  const [liveEntries, setLiveEntries] = useState<LeaderboardEntry[] | null>(null);
  const [isUsingLiveData, setIsUsingLiveData] = useState(false);

  // Pull live monthly rankings from Supabase RPC (gracefully falls back to sample data until migration is run)
  useEffect(() => {
    let isMounted = true;
    setLiveEntries(null);
    Promise.resolve(
      supabase.rpc('get_monthly_leaderboard', {
        p_month: selectedMonth,
        p_region: activeRegion,
        p_state: activeRegion === 'INDIA' && selectedState !== 'ALL' ? selectedState : null,
        p_country: activeRegion === 'OTHER' && selectedCountry !== 'ALL' ? selectedCountry : null,
        p_limit: 50,
      })
    )
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (!error && Array.isArray(data)) {
          const mapped: LeaderboardEntry[] = data.map((row: any, idx: number) => ({
            id: `live-${selectedMonth}-${activeRegion}-${idx}-${row.username}`,
            username: row.username || 'sacred_devotee',
            region: row.region === 'OTHER' ? 'OTHER' : 'INDIA',
            country: row.country || 'India',
            state: row.state || undefined,
            month: selectedMonth,
            amount: Number(row.total_amount || 0),
            sevasCount: Number(row.seva_count || 0),
          }));
          setLiveEntries(mapped);
          setIsUsingLiveData(true);
        } else {
          setIsUsingLiveData(false);
        }
      })
      .catch(() => {
        if (isMounted) setIsUsingLiveData(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedMonth, activeRegion, selectedState, selectedCountry]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedCountry = (user as any)?.country || localStorage.getItem('vdonations_selected_country') || '';
    const savedState = (user as any)?.state || localStorage.getItem('vdonations_selected_state') || '';
    setUserCountry(savedCountry);
    setUserState(savedState);
  }, [user]);

  // Strict restriction: only show "Offer Seva Now" if the devotee belongs to the selected state/country/region
  const canDonateInSelectedView = useMemo(() => {
    if (!userCountry) return false;
    if (activeRegion === 'INDIA') {
      if (userCountry !== 'India') return false;
      if (selectedState !== 'ALL') {
        return userState === selectedState;
      }
      return true;
    }
    if (userCountry === 'India') return false;
    if (selectedCountry !== 'ALL') {
      return userCountry === selectedCountry;
    }
    return true;
  }, [activeRegion, selectedState, selectedCountry, userCountry, userState]);

  const monthRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLDivElement>(null);
  const countryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (monthRef.current && !monthRef.current.contains(event.target as Node)) {
        setIsMonthOpen(false);
      }
      if (stateRef.current && !stateRef.current.contains(event.target as Node)) {
        setIsStateOpen(false);
      }
      if (countryRef.current && !countryRef.current.contains(event.target as Node)) {
        setIsCountryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return INDIA_STATES;
    return INDIA_STATES.filter((s) => s.toLowerCase().includes(q));
  }, [stateSearch]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return OTHER_COUNTRIES;
    return OTHER_COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  }, [countrySearch]);

  const selectedMonthLabel =
    LEADERBOARD_MONTHS.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  // Ranked entries: live Supabase RPC data when migration is active, otherwise sample fallback
  const rankedEntries = useMemo(() => {
    if (liveEntries !== null) {
      return [...liveEntries].sort((a, b) => b.amount - a.amount);
    }
    return LEADERBOARD_DATA.filter((entry) => {
      if (entry.region !== activeRegion) return false;
      if (entry.month !== selectedMonth) return false;
      if (activeRegion === 'INDIA' && selectedState !== 'ALL') {
        return entry.state === selectedState;
      }
      if (activeRegion === 'OTHER' && selectedCountry !== 'ALL') {
        return entry.country === selectedCountry;
      }
      return true;
    }).sort((a, b) => b.amount - a.amount);
  }, [liveEntries, activeRegion, selectedMonth, selectedState, selectedCountry]);

  const topThree = rankedEntries.slice(0, 3);
  const remaining = rankedEntries.slice(3);
  const totalAmount = rankedEntries.reduce((sum, e) => sum + e.amount, 0);

  const activeLocationLabel =
    activeRegion === 'INDIA'
      ? selectedState !== 'ALL'
        ? selectedState
        : 'India'
      : selectedCountry !== 'ALL'
      ? selectedCountry
      : 'Other Countries';

  const handleRegionChange = (region: LeaderboardRegion) => {
    setActiveRegion(region);
    setIsMonthOpen(false);
    setIsStateOpen(false);
    setIsCountryOpen(false);
    if (region !== 'INDIA') {
      setSelectedState('ALL');
      setStateSearch('');
    } else {
      setSelectedCountry('ALL');
      setCountrySearch('');
    }
  };

  if (!leaderboardVisible && !isSuperAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-1 sm:px-4 py-10 font-sans">
        <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 p-8 sm:p-10 text-center space-y-4 shadow-md">
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 flex items-center justify-center">
            <EyeOff className="w-7 h-7 text-devotional-maroon dark:text-amber-400" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
              Leaderboard Currently Unavailable
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
              The Seva Leaderboard is temporarily turned off by the administrator.
            </p>
          </div>
          <Link
            href="/devotee/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-devotional-maroon text-amber-200 text-xs sm:text-sm font-bold hover:brightness-110 transition-all shadow-md"
          >
            <span>Back to Devotee Home</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto font-sans px-0 sm:px-2 pb-8">
      {!leaderboardVisible && isSuperAdmin && (
        <div className="px-4 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 shrink-0" />
            <span>Super Admin Preview: Leaderboard is currently hidden from devotees.</span>
          </span>
          <Link
            href="/admin/super/dashboard"
            className="underline hover:opacity-80 shrink-0"
          >
            Manage
          </Link>
        </div>
      )}
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-devotional-maroon via-devotional-maroon-dark to-stone-950 text-white p-5 sm:p-7 rounded-2xl sm:rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-devotional-gold/40 relative overflow-hidden">
        <div className="space-y-1.5 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-bold uppercase tracking-wider border border-amber-400/30">
            <Flame className="w-3.5 h-3.5 text-devotional-saffron animate-pulse" />
            <span>Monthly Seva Honors</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-amber-300 leading-snug">
            Seva Leaderboard
          </h1>
          <p className="text-amber-100/80 text-xs sm:text-sm max-w-md">
            Honoring top devotees by username across India, each state, and around the world.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-amber-300/30 rounded-2xl px-4 py-2.5 shrink-0 relative z-10">
          <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-amber-200/80 font-bold">
              {selectedMonthLabel}
            </p>
            <p className="text-sm sm:text-base font-serif font-bold text-white">
              {formatINR(totalAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Controls Card: Two Classes (India / Other Countries) + Month + India State Filter */}
      <div className="relative z-30 bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Main Class Switcher */}
          <div className="inline-flex p-1 rounded-2xl bg-amber-50 dark:bg-stone-800 border border-amber-200/80 dark:border-stone-700 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleRegionChange('INDIA')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeRegion === 'INDIA'
                  ? 'bg-devotional-maroon text-amber-200 shadow-md'
                  : 'text-stone-600 dark:text-stone-300 hover:text-devotional-maroon dark:hover:text-amber-300'
              }`}
            >
              <span>🇮🇳</span>
              <span>India</span>
            </button>
            <button
              type="button"
              onClick={() => handleRegionChange('OTHER')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeRegion === 'OTHER'
                  ? 'bg-devotional-maroon text-amber-200 shadow-md'
                  : 'text-stone-600 dark:text-stone-300 hover:text-devotional-maroon dark:hover:text-amber-300'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Other Countries</span>
            </button>
          </div>

          {/* Custom Month Selector Dropdown */}
          <div className="relative w-full sm:w-56" ref={monthRef}>
            <button
              type="button"
              onClick={() => {
                setIsMonthOpen((prev) => !prev);
                setIsStateOpen(false);
                setIsCountryOpen(false);
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/90 border flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-stone-800 dark:text-stone-100 transition-all cursor-pointer ${
                isMonthOpen
                  ? 'border-devotional-gold ring-2 ring-amber-400/30'
                  : 'border-stone-200 dark:border-stone-700 hover:border-amber-400/70'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Calendar className="w-4 h-4 text-devotional-saffron shrink-0" />
                <span className="truncate">{selectedMonthLabel}</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 transition-transform ${
                  isMonthOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isMonthOpen && (
              <div className="absolute right-0 left-0 sm:left-auto sm:w-60 top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-stone-950 border-2 border-amber-400/70 dark:border-amber-500/60 shadow-2xl overflow-hidden flex flex-col">
                <div className="px-3.5 py-2.5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-amber-50/60 dark:bg-stone-900">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-devotional-maroon dark:text-amber-400">
                    Select Month
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMonthOpen(false)}
                    className="text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2 space-y-1">
                  {LEADERBOARD_MONTHS.map((month) => {
                    const isSelected = selectedMonth === month.value;
                    return (
                      <button
                        key={month.value}
                        type="button"
                        onClick={() => {
                          setSelectedMonth(month.value);
                          setIsMonthOpen(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-devotional-maroon text-amber-200 font-bold shadow-sm'
                            : 'text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800'
                        }`}
                      >
                        <span>{month.label}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Special State Option (India only) */}
        {activeRegion === 'INDIA' && (
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-devotional-maroon dark:text-amber-400 shrink-0">
              <MapPin className="w-4 h-4 text-devotional-saffron" />
              <span>Filter by State:</span>
            </div>

            <div className="flex items-center gap-2 flex-1">
              {/* Custom Searchable State Dropdown */}
              <div className="relative flex-1 sm:max-w-xs" ref={stateRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsStateOpen((prev) => !prev);
                    setIsMonthOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-800/90 border flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-100 transition-all cursor-pointer ${
                    isStateOpen
                      ? 'border-devotional-gold ring-2 ring-amber-400/30'
                      : 'border-amber-300/70 dark:border-amber-600/50 hover:border-amber-400'
                  }`}
                >
                  <span className="truncate">
                    {selectedState === 'ALL' ? 'All 28 States' : selectedState}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 transition-transform ${
                      isStateOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isStateOpen && (
                  <div className="absolute left-0 right-0 sm:w-80 top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-stone-950 border-2 border-amber-400/70 dark:border-amber-500/60 shadow-2xl overflow-hidden flex flex-col max-h-80">
                    {/* Header + Search */}
                    <div className="p-3 border-b border-stone-100 dark:border-stone-800 space-y-2 bg-amber-50/60 dark:bg-stone-900 shrink-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-devotional-maroon dark:text-amber-400">
                          India States ({filteredStates.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsStateOpen(false)}
                          className="text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={stateSearch}
                          onChange={(e) => setStateSearch(e.target.value)}
                          placeholder="Search state..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 placeholder:text-stone-400 outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    {/* Scrollable Options */}
                    <div className="p-2 overflow-y-auto flex-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedState('ALL');
                          setStateSearch('');
                          setIsStateOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          selectedState === 'ALL'
                            ? 'bg-devotional-maroon text-amber-200 font-bold shadow-sm'
                            : 'text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>🇮🇳</span>
                          <span>All 28 States</span>
                        </span>
                        {selectedState === 'ALL' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </button>

                      <div className="h-[1px] bg-stone-100 dark:bg-stone-800 my-1" />

                      {filteredStates.map((stateName) => {
                        const isSelected = selectedState === stateName;
                        return (
                          <button
                            key={stateName}
                            type="button"
                            onClick={() => {
                              setSelectedState(stateName);
                              setStateSearch('');
                              setIsStateOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-devotional-maroon text-amber-200 font-bold shadow-sm'
                                : 'text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800'
                            }`}
                          >
                            <span className="truncate font-medium">{stateName}</span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                            )}
                          </button>
                        );
                      })}

                      {filteredStates.length === 0 && (
                        <div className="py-4 text-center text-xs text-stone-400">
                          No matching state found.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {selectedState !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedState('ALL');
                    setStateSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-xs font-bold text-stone-700 dark:text-stone-200 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>All States</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Country Filter Option (Other Countries only) */}
        {activeRegion === 'OTHER' && (
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-devotional-maroon dark:text-amber-400 shrink-0">
              <Globe className="w-4 h-4 text-devotional-saffron" />
              <span>Filter by Country:</span>
            </div>

            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 sm:max-w-xs" ref={countryRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsCountryOpen((prev) => !prev);
                    setIsMonthOpen(false);
                    setIsStateOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-stone-800/90 border flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-100 transition-all cursor-pointer ${
                    isCountryOpen
                      ? 'border-devotional-gold ring-2 ring-amber-400/30'
                      : 'border-amber-300/70 dark:border-amber-600/50 hover:border-amber-400'
                  }`}
                >
                  <span className="truncate">
                    {selectedCountry === 'ALL' ? 'All Countries' : selectedCountry}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 transition-transform ${
                      isCountryOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isCountryOpen && (
                  <div className="absolute left-0 right-0 sm:w-80 top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-stone-950 border-2 border-amber-400/70 dark:border-amber-500/60 shadow-2xl overflow-hidden flex flex-col max-h-80">
                    {/* Header + Search */}
                    <div className="p-3 border-b border-stone-100 dark:border-stone-800 space-y-2 bg-amber-50/60 dark:bg-stone-900 shrink-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-devotional-maroon dark:text-amber-400">
                          Countries ({filteredCountries.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsCountryOpen(false)}
                          className="text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          placeholder="Search country..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 placeholder:text-stone-400 outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    {/* Scrollable Country Options */}
                    <div className="p-2 overflow-y-auto flex-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCountry('ALL');
                          setCountrySearch('');
                          setIsCountryOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          selectedCountry === 'ALL'
                            ? 'bg-devotional-maroon text-amber-200 font-bold shadow-sm'
                            : 'text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Globe className="w-4 h-4 shrink-0" />
                          <span>All Countries</span>
                        </span>
                        {selectedCountry === 'ALL' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </button>

                      <div className="h-[1px] bg-stone-100 dark:bg-stone-800 my-1" />

                      {filteredCountries.map((countryName) => {
                        const isSelected = selectedCountry === countryName;
                        return (
                          <button
                            key={countryName}
                            type="button"
                            onClick={() => {
                              setSelectedCountry(countryName);
                              setCountrySearch('');
                              setIsCountryOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-devotional-maroon text-amber-200 font-bold shadow-sm'
                                : 'text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800'
                            }`}
                          >
                            <span className="truncate font-medium">{countryName}</span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                            )}
                          </button>
                        );
                      })}

                      {filteredCountries.length === 0 && (
                        <div className="py-4 text-center text-xs text-stone-400">
                          No matching country found.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {selectedCountry !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountry('ALL');
                    setCountrySearch('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-xs font-bold text-stone-700 dark:text-stone-200 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>All Countries</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {rankedEntries.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 p-8 sm:p-10 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 flex items-center justify-center text-2xl">
            🪔
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-serif font-bold text-devotional-maroon dark:text-amber-400">
              Still no one has offered a donation from {activeLocationLabel}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
              {canDonateInSelectedView
                ? `Be the first devotee from ${activeLocationLabel} to appear on the ${selectedMonthLabel} leaderboard.`
                : `No contributions recorded for ${selectedMonthLabel} yet. Only devotees registered in ${activeLocationLabel} can offer seva under this category.`}
            </p>
          </div>
          {canDonateInSelectedView && (
            <Link
              href="/donate"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-devotional-maroon text-amber-200 text-xs sm:text-sm font-bold hover:brightness-110 transition-all shadow-md"
            >
              <span>Offer Seva Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Section Label */}
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm sm:text-base font-serif font-bold text-devotional-maroon dark:text-amber-400">
              {activeRegion === 'INDIA'
                ? selectedState === 'ALL'
                  ? `Top Donors in India • ${selectedMonthLabel}`
                  : `Top Donors in ${selectedState} • ${selectedMonthLabel}`
                : selectedCountry === 'ALL'
                ? `Top Donors Worldwide • ${selectedMonthLabel}`
                : `Top Donors in ${selectedCountry} • ${selectedMonthLabel}`}
            </h2>
            <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
              {rankedEntries.length} {rankedEntries.length === 1 ? 'Devotee' : 'Devotees'}
            </span>
          </div>

          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            {topThree.map((entry, idx) => {
              const rank = idx + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;

              const style = isFirst
                ? {
                    order: 'sm:order-2',
                    border: 'border-amber-400 dark:border-amber-500',
                    bg: 'bg-gradient-to-b from-amber-50 via-white to-amber-50/60 dark:from-amber-950/50 dark:via-stone-900 dark:to-stone-900',
                    badge: 'bg-gradient-to-r from-amber-400 to-yellow-500 text-stone-950',
                    avatar: 'from-amber-400 to-amber-600 text-stone-950',
                    medal: '🥇',
                    height: 'sm:py-7',
                  }
                : isSecond
                ? {
                    order: 'sm:order-1',
                    border: 'border-stone-300 dark:border-stone-600',
                    bg: 'bg-gradient-to-b from-stone-50 via-white to-stone-50/60 dark:from-stone-800/70 dark:via-stone-900 dark:to-stone-900',
                    badge: 'bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-100',
                    avatar: 'from-stone-300 to-stone-500 text-stone-950',
                    medal: '🥈',
                    height: 'sm:py-5',
                  }
                : {
                    order: 'sm:order-3',
                    border: 'border-orange-300/80 dark:border-orange-800',
                    bg: 'bg-gradient-to-b from-orange-50/70 via-white to-orange-50/40 dark:from-orange-950/30 dark:via-stone-900 dark:to-stone-900',
                    badge: 'bg-orange-200 dark:bg-orange-900/70 text-orange-950 dark:text-orange-100',
                    avatar: 'from-orange-300 to-amber-700 text-white',
                    medal: '🥉',
                    height: 'sm:py-5',
                  };

              return (
                <div
                  key={entry.id}
                  className={`${style.order} ${style.bg} ${style.height} rounded-3xl border-2 ${style.border} p-5 shadow-md flex flex-col items-center text-center gap-2.5 relative`}
                >
                  {isFirst && (
                    <Crown className="w-6 h-6 text-amber-500 fill-amber-300/70 absolute -top-3.5" />
                  )}

                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${style.badge}`}>
                    {style.medal} Rank #{rank}
                  </span>

                  <div
                    className={`w-14 h-14 rounded-full bg-gradient-to-br ${style.avatar} flex items-center justify-center font-serif font-bold text-xl shadow-inner border-2 border-white dark:border-stone-800`}
                  >
                    {entry.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="w-full min-w-0">
                    <p className="font-mono font-bold text-sm text-stone-900 dark:text-white truncate">
                      @{entry.username}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                      {activeRegion === 'INDIA' ? entry.state : entry.country}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-stone-200/70 dark:border-stone-700/70 w-full">
                    <p className="text-base sm:text-lg font-serif font-bold text-devotional-maroon dark:text-amber-300">
                      {formatINR(entry.amount)}
                    </p>
                    <p className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                      {entry.sevasCount} {entry.sevasCount === 1 ? 'Seva' : 'Sevas'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Remaining Ranked List */}
          {remaining.length > 0 && (
            <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
              <div className="px-4 sm:px-5 py-3 bg-amber-50/70 dark:bg-stone-800/70 border-b border-stone-200/70 dark:border-stone-800 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                <span>Rank & Username</span>
                <span>Total Seva</span>
              </div>

              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {remaining.map((entry, idx) => {
                  const rank = idx + 4;
                  return (
                    <div
                      key={entry.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/40 dark:hover:bg-stone-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-xs font-bold text-stone-600 dark:text-stone-300 shrink-0">
                          {rank}
                        </span>
                        <div className="w-9 h-9 rounded-full bg-devotional-maroon/10 dark:bg-amber-500/15 text-devotional-maroon dark:text-amber-300 flex items-center justify-center font-serif font-bold text-sm shrink-0">
                          {entry.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-mono font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 truncate">
                            @{entry.username}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                            {activeRegion === 'INDIA' ? entry.state : entry.country} • {entry.sevasCount}{' '}
                            {entry.sevasCount === 1 ? 'Seva' : 'Sevas'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-serif font-bold text-sm sm:text-base text-devotional-maroon dark:text-amber-300">
                          {formatINR(entry.amount)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subtle Data Source Note */}
          {!isUsingLiveData && (
            <p className="text-center text-[11px] text-stone-400 dark:text-stone-500">
              Showing preview rankings until the Supabase leaderboard migration is applied.
            </p>
          )}
        </>
      )}
    </div>
  );
}
