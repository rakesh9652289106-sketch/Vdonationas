'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Globe, MapPin, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';

interface InitiativeDonorRow {
  id: string;
  donation_id?: string;
  donor_name?: string;
  donor_email?: string;
  donor_phone?: string;
  donor_city?: string;
  donor_state?: string;
  donor_country?: string;
  donor_gotram?: string;
  donor_sankethanamam?: string;
  amount: number;
  status: string;
  is_anonymous?: boolean;
  dedication_msg?: string;
  created_at: string;
}

export default function InitiativeDonorsView({
  initiativeId,
  initiativeCode,
}: {
  initiativeId?: string;
  initiativeCode: string;
}) {
  const [rows, setRows] = useState<InitiativeDonorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');

  const loadDonors = async () => {
    setLoading(true);
    try {
      let targetId = initiativeId;
      if (!targetId) {
        const { data: ini } = await supabase
          .from('initiatives')
          .select('id')
          .eq('code', initiativeCode)
          .maybeSingle();
        targetId = ini?.id;
      }

      if (!targetId) {
        setRows([]);
        return;
      }

      const { data, error } = await supabase
        .from('donations')
        .select(
          'id, donation_id, donor_name, donor_email, donor_phone, donor_city, donor_state, donor_country, donor_gotram, donor_sankethanamam, amount, status, is_anonymous, dedication_msg, created_at'
        )
        .eq('initiative_id', targetId)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setRows(data as InitiativeDonorRow[]);
      } else {
        setRows([]);
      }
    } catch (err) {
      console.warn('[InitiativeDonorsView] Error loading donors:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonors();
  }, [initiativeId, initiativeCode]);

  const verifiedStatuses = ['SUCCESS', 'PAID', 'VERIFIED'];

  const countries = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((r) => {
      const key = (r.donor_country || 'Unspecified').trim();
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const states = useMemo(() => {
    const map = new Map<string, number>();
    rows
      .filter((r) => countryFilter === 'ALL' || (r.donor_country || 'Unspecified') === countryFilter)
      .forEach((r) => {
        const key = (r.donor_state || 'Unspecified').trim();
        map.set(key, (map.get(key) || 0) + 1);
      });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows, countryFilter]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const c = (r.donor_country || 'Unspecified').trim();
      const s = (r.donor_state || 'Unspecified').trim();
      if (countryFilter !== 'ALL' && c !== countryFilter) return false;
      if (stateFilter !== 'ALL' && s !== stateFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (r.donor_name || '').toLowerCase().includes(q) ||
          (r.donor_email || '').toLowerCase().includes(q) ||
          (r.donor_city || '').toLowerCase().includes(q) ||
          (r.donor_state || '').toLowerCase().includes(q) ||
          (r.donor_country || '').toLowerCase().includes(q) ||
          (r.donation_id || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, countryFilter, stateFilter, searchQuery]);

  const verifiedRows = rows.filter((r) => verifiedStatuses.includes((r.status || '').toUpperCase()));
  const totalVerifiedAmount = verifiedRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return (
    <div className="space-y-5 pt-2">
      {/* Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-base text-amber-300 flex items-center gap-2">
            <Users className="w-4 h-4 text-devotional-saffron" /> Initiative Donors &amp; Geography
          </h3>
          <p className="text-[11px] text-stone-400">
            Track supporters, amounts, cities, states, and countries for {initiativeCode}.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDonors}
          className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs text-stone-200 font-semibold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-stone-900 border border-stone-800 space-y-1">
          <span className="text-[10px] uppercase font-bold text-stone-400 block">Total Records</span>
          <span className="text-xl font-serif font-bold text-white">{rows.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-stone-900 border border-stone-800 space-y-1">
          <span className="text-[10px] uppercase font-bold text-stone-400 block">Verified Total</span>
          <span className="text-xl font-serif font-bold text-emerald-400">
            ₹{totalVerifiedAmount.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-stone-900 border border-stone-800 space-y-1">
          <span className="text-[10px] uppercase font-bold text-stone-400 block flex items-center gap-1">
            <Globe className="w-3 h-3 text-amber-400" /> Countries
          </span>
          <span className="text-xl font-serif font-bold text-amber-300">{countries.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-stone-900 border border-stone-800 space-y-1">
          <span className="text-[10px] uppercase font-bold text-stone-400 block flex items-center gap-1">
            <MapPin className="w-3 h-3 text-devotional-saffron" /> States / Regions
          </span>
          <span className="text-xl font-serif font-bold text-stone-200">{states.length}</span>
        </div>
      </div>

      {/* Search & Geography Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search donor name, email, city, state, country, or ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <select
          value={countryFilter}
          onChange={(e) => {
            setCountryFilter(e.target.value);
            setStateFilter('ALL');
          }}
          aria-label="Filter by Country"
          className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs font-semibold text-stone-200"
        >
          <option value="ALL">All Countries</option>
          {countries.map(([country, count]) => (
            <option key={country} value={country}>
              {country} ({count})
            </option>
          ))}
        </select>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          aria-label="Filter by State"
          className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs font-semibold text-stone-200"
        >
          <option value="ALL">All States / Regions</option>
          {states.map(([state, count]) => (
            <option key={state} value={state}>
              {state} ({count})
            </option>
          ))}
        </select>
      </div>

      {/* Country Summary Chips */}
      {countries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {countries.map(([country, count]) => (
            <button
              key={country}
              type="button"
              onClick={() => {
                setCountryFilter(countryFilter === country ? 'ALL' : country);
                setStateFilter('ALL');
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                countryFilter === country
                  ? 'bg-amber-400 text-stone-950 border-amber-300'
                  : 'bg-stone-900 text-amber-200 border-stone-700 hover:border-amber-400/60'
              }`}
            >
              {country}: {count}
            </button>
          ))}
        </div>
      )}

      {/* Donor Table */}
      <div className="rounded-2xl border border-stone-800 bg-stone-900/50 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-stone-400">Loading donor records...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-stone-600 mx-auto" />
            <p className="text-xs text-stone-400 font-semibold">
              No donor records found for this initiative yet.
            </p>
            <p className="text-[11px] text-stone-500">
              Verified contributions with donor city, state, and country will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-300">
              <thead className="bg-stone-950/80 text-[10px] uppercase text-stone-400 border-b border-stone-800">
                <tr>
                  <th className="p-3">Donor</th>
                  <th className="p-3">Place (City, State)</th>
                  <th className="p-3">Country</th>
                  <th className="p-3">Gotram</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/70">
                {filtered.map((r) => {
                  const isVerified = verifiedStatuses.includes((r.status || '').toUpperCase());
                  const place = [r.donor_city, r.donor_state].filter(Boolean).join(', ') || 'Unspecified';
                  return (
                    <tr key={r.id} className="hover:bg-stone-900/70">
                      <td className="p-3">
                        <p className="font-bold text-white">
                          {r.donor_name || 'Anonymous'}
                          {r.is_anonymous && (
                            <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400">
                              Anon
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-stone-500 font-mono">
                          {r.donation_id || r.id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="p-3 text-stone-300">{place}</td>
                      <td className="p-3 font-semibold text-amber-300">
                        {r.donor_country || 'Unspecified'}
                      </td>
                      <td className="p-3 text-stone-400 text-[11px]">{r.donor_gotram || '—'}</td>
                      <td className="p-3 text-right font-bold text-emerald-400">
                        ₹{Number(r.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isVerified
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : 'bg-amber-950 text-amber-400 border border-amber-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3 text-[11px] text-stone-400 whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
