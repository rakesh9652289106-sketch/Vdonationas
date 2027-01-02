'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MOCK_TEMPLES, MOCK_DONATIONS } from '@/lib/mock-data';
import { useLanguage } from '@/lib/language-context';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import {
  Building2,
  QrCode,
  Zap,
  Flame,
  Award,
  TrendingUp,
  Users,
  Utensils,
  Sparkles,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { templeService } from '@/lib/supabase-service';
import { supabase } from '@/lib/supabase';
import { getActiveCampaigns } from '@/lib/temple-governance-store';
import { Campaign } from '@/lib/types';

export default function TempleAdminDashboardPage() {
  const { t } = useLanguage();
  const { confirmAction, showAlert } = useConfirmAlert();
  const [temple, setTemple] = useState({
    id: '',
    name: 'Sri Vasavi Kanyaka Parameswari Matha',
    code: 'TPL-VASAVI-001',
    city: 'Penugonda',
    deity: 'Sri Vasavi Kanyaka Parameswari Ammavaru',
    verificationStatus: 'VERIFIED',
  });
  const [autoScaleSlots, setAutoScaleSlots] = useState(false);
  const [chartPeriod, setChartPeriod] = useState<'WEEKLY' | 'MONTHLY' | 'YEARLY'>('WEEKLY');
  const [activeCampaigns, setActiveCampaigns] = useState<Campaign[]>([]);
  const [templeDonations, setTempleDonations] = useState<{ amount: number; created_at: string; user_id?: string | null; donor_email?: string | null }[]>([]);

  useEffect(() => {
    const syncCampaigns = () => {
      const list = getActiveCampaigns().filter((c) => c.status === 'ACTIVE');
      setActiveCampaigns(list);
    };
    syncCampaigns();
    window.addEventListener('campaigns_updated', syncCampaigns);
    return () => {
      window.removeEventListener('campaigns_updated', syncCampaigns);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedName = localStorage.getItem('vdonations_temple_name');
      const storedCode = localStorage.getItem('vdonations_temple_code');
      const storedTempleId = localStorage.getItem('vdonations_temple_id') || 'a0000000-0000-0000-0000-000000000001';

      if (storedName || storedCode || storedTempleId) {
        setTemple((prev) => ({
          ...prev,
          id: storedTempleId,
          name: storedName || prev.name,
          code: storedCode || prev.code,
        }));
      }

      if (storedTempleId) {
        templeService.getTempleById(storedTempleId).then((data) => {
          if (data) {
            setTemple({
              id: data.id,
              name: data.name,
              code: data.code,
              city: `${data.city}, ${data.state}`,
              deity: data.deity,
              verificationStatus: data.verificationStatus,
            });
          }
        });

        // Strictly load ONLY verified donations for THIS specific temple
        supabase
          .from('donations')
          .select('amount, created_at, user_id, donor_email, status')
          .eq('temple_id', storedTempleId)
          .in('status', ['SUCCESS', 'PAID', 'VERIFIED'])
          .then(({ data, error }) => {
            if (!error && Array.isArray(data)) {
              setTempleDonations(
                data.map((d: any) => ({
                  amount: Number(d.amount || 0),
                  created_at: d.created_at,
                  user_id: d.user_id,
                  donor_email: d.donor_email,
                }))
              );
            } else {
              setTempleDonations([]);
            }
          });
      }
    }
  }, []);

  const handleToggleAutoScale = async () => {
    const nextState = !autoScaleSlots;
    const confirmed = await confirmAction({
      title: nextState
        ? 'Activate Festival Rush Auto-Scaling?'
        : 'Switch to Manual Slot Limits?',
      message: nextState
        ? 'Enabling Brahmotsavam Auto-Scaling will dynamically increase Darshan, Suprabhatam, and queue capacities during peak crowd hours to prevent counter bottlenecks.'
        : 'Switching to Manual Slots will disable automatic batch expansion and enforce strict predefined quota caps.',
      confirmText: nextState ? 'Activate Auto-Scaling' : 'Switch to Manual',
      variant: nextState ? 'change' : 'warning',
    });

    if (!confirmed) return;

    setAutoScaleSlots(nextState);
    showAlert({
      type: nextState ? 'change' : 'warning',
      title: nextState ? 'Auto-Scaling Activated' : 'Manual Mode Active',
      message: nextState
        ? 'Brahmotsavam festival queue auto-scaler is now active.'
        : 'Devotee slots are now restricted to manual quotas.',
    });
  };

  // Compute strictly REAL collections for THIS temple (zero if none donated!)
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const todayTotal = templeDonations
    .filter((d) => new Date(d.created_at).getTime() >= startOfToday)
    .reduce((sum, d) => sum + d.amount, 0);

  const monthDonations = templeDonations.filter((d) => {
    const dt = new Date(d.created_at);
    return dt.getMonth() === currentMonth && dt.getFullYear() === currentYear;
  });
  const monthTotal = monthDonations.reduce((sum, d) => sum + d.amount, 0);
  const monthDevoteeCount = new Set(
    monthDonations.map((d) => d.user_id || d.donor_email).filter(Boolean)
  ).size;

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weeklyTotals = [0, 0, 0, 0, 0, 0, 0];
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const jsDay = weekStart.getDay();
  const diffToMonday = jsDay === 0 ? 6 : jsDay - 1;
  weekStart.setDate(weekStart.getDate() - diffToMonday);
  templeDonations.forEach((d) => {
    const dt = new Date(d.created_at);
    if (dt.getTime() >= weekStart.getTime()) {
      const idx = dt.getDay() === 0 ? 6 : dt.getDay() - 1;
      weeklyTotals[idx] += d.amount;
    }
  });
  const weeklyData = dayNames.map((label, idx) => ({ label, total: weeklyTotals[idx] }));

  const monthlyTotals = [0, 0, 0, 0];
  monthDonations.forEach((d) => {
    const dayOfMonth = new Date(d.created_at).getDate();
    const wkIdx = Math.min(3, Math.floor((dayOfMonth - 1) / 7));
    monthlyTotals[wkIdx] += d.amount;
  });
  const monthlyData = ['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((label, idx) => ({
    label,
    total: monthlyTotals[idx],
  }));

  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const yearlyTotals = new Array(12).fill(0);
  templeDonations.forEach((d) => {
    const dt = new Date(d.created_at);
    if (dt.getFullYear() === currentYear) {
      yearlyTotals[dt.getMonth()] += d.amount;
    }
  });
  const yearlyData = monthLabels.map((label, idx) => ({ label, total: yearlyTotals[idx] }));

  const salesData =
    chartPeriod === 'WEEKLY'
      ? weeklyData
      : chartPeriod === 'MONTHLY'
      ? monthlyData
      : yearlyData;

  const periodTotal = salesData.reduce((sum, item) => sum + item.total, 0);
  const periodTitle =
    chartPeriod === 'WEEKLY'
      ? 'Weekly Seva Collection Overview'
      : chartPeriod === 'MONTHLY'
      ? 'Monthly Seva Collection Overview'
      : 'Yearly Seva Collection Overview';

  const campaignSummaryLabel =
    activeCampaigns.length === 0
      ? 'No active campaigns'
      : activeCampaigns.length === 1
      ? activeCampaigns[0].title
      : activeCampaigns.slice(0, 2).map((c) => c.title).join(' & ');

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-8 space-y-4 sm:space-y-8 font-sans">
      {/* 3D DEVOTIONAL TEMPLE ADMIN HEADER BANNER */}
      <div className="bg-gradient-to-r from-devotional-maroon via-devotional-maroon-dark to-stone-950 text-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-2 border-devotional-gold/60 relative overflow-hidden diya-glow-pulse">
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase border border-amber-400/30">
              <Building2 className="w-3.5 h-3.5 text-devotional-saffron" /> Devasthanam Portal
            </div>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 font-bold shadow-sm">
              {temple.code}
            </span>
          </div>
          <h1 className="text-xl sm:text-3xl font-serif font-bold text-amber-300">
            {temple.name}
          </h1>
          <p className="text-amber-100/80 text-xs leading-relaxed max-w-2xl">
            {temple.city} • {temple.deity} • Exclusive Single-Temple Management
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 w-full lg:w-auto relative z-10">
          <Link
            href="/admin/temple/communications"
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-gold"
          >
            <MessageSquare className="w-4 h-4 text-devotional-maroon" /> Super Admin Desk & Requests
          </Link>
          <Link
            href="/admin/temple/qr-display"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-xs hover:brightness-110 transition-all flex items-center justify-center gap-1.5 shadow-gold"
          >
            <QrCode className="w-4 h-4 text-amber-300" /> Counter QR Mode
          </Link>
        </div>
      </div>

      {/* FESTIVAL HIGH-DEMAND SEVA AUTO-SCALER WIDGET */}
      <div className="bg-white dark:bg-stone-900 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-devotional-gold/40 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 text-xs hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 transform">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-devotional-saffron flex items-center justify-center font-bold text-base shrink-0 border border-amber-300">
            <Zap className="w-5 h-5 sm:w-6 sm:h-6 animate-bounce text-devotional-saffron" />
          </div>
          <div className="min-w-0">
            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[9px] sm:text-[10px] uppercase">
              FESTIVAL RUSH AUTO-SCALING ENGINE
            </span>
            <p className="font-serif font-bold text-stone-900 dark:text-stone-100 text-sm sm:text-base mt-0.5 truncate">
              Annual Brahmotsavam Seva Queue Auto-Allocation
            </p>
            <p className="text-stone-500 text-[11px] line-clamp-2">
              Automatically increases Darshan & Suprabhatam slot booking capacity during peak crowd hours.
            </p>
          </div>
        </div>

        <button
          onClick={handleToggleAutoScale}
          className={`w-full sm:w-auto px-4 py-2.5 sm:px-5 sm:py-3 font-bold rounded-xl sm:rounded-2xl text-xs transition-all shrink-0 shadow-md text-center cursor-pointer ${
            autoScaleSlots
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300'
          }`}
        >
          {autoScaleSlots ? '✓ AUTO-SCALING ACTIVE' : 'MANUAL SLOTS'}
        </button>
      </div>

      {/* ADMIN 3D STAT CARDS WITH HOVER MOTION */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-stone-900 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-devotional-gold/40 shadow-xl hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 transform hover:border-amber-400 hover:ring-2 hover:ring-amber-300/40 space-y-1.5 sm:space-y-2">
          <p className="text-[11px] sm:text-xs text-stone-500 font-bold uppercase tracking-wider flex items-center gap-1 truncate">
            <Flame className="w-3.5 h-3.5 text-devotional-saffron shrink-0" /> Today's Collections
          </p>
          <p className="text-lg sm:text-2xl font-bold font-serif text-devotional-maroon dark:text-amber-400">
            ₹{todayTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-emerald-600 font-semibold truncate">
            {todayTotal > 0 ? 'Verified offerings today' : 'No offerings yet today'}
          </p>
        </div>

        <div className="bg-white dark:bg-stone-900 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-devotional-gold/40 shadow-xl hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 transform hover:border-amber-400 hover:ring-2 hover:ring-amber-300/40 space-y-1.5 sm:space-y-2">
          <p className="text-[11px] sm:text-xs text-stone-500 font-bold uppercase tracking-wider flex items-center gap-1 truncate">
            <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0" /> This Month Total
          </p>
          <p className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 truncate">
            ₹{monthTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-amber-700 font-semibold truncate">
            {monthDevoteeCount} {monthDevoteeCount === 1 ? 'Devotee' : 'Devotees'}
          </p>
        </div>

        <div className="bg-white dark:bg-stone-900 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-devotional-gold/40 shadow-xl hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 transform hover:border-amber-400 hover:ring-2 hover:ring-amber-300/40 space-y-1.5 sm:space-y-2">
          <p className="text-[11px] sm:text-xs text-stone-500 font-bold uppercase tracking-wider flex items-center gap-1 truncate">
            <QrCode className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> QR Counters
          </p>
          <p className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
            4 Counters
          </p>
          <p className="text-[10px] text-emerald-600 font-semibold truncate">Verified destinations</p>
        </div>

        <div className="bg-white dark:bg-stone-900 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-devotional-gold/40 shadow-xl hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300 transform hover:border-amber-400 hover:ring-2 hover:ring-amber-300/40 space-y-1.5 sm:space-y-2">
          <p className="text-[11px] sm:text-xs text-stone-500 font-bold uppercase tracking-wider flex items-center gap-1 truncate">
            <Sparkles className="w-3.5 h-3.5 text-devotional-saffron shrink-0" /> Campaigns
          </p>
          <p className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
            {activeCampaigns.length} Active
          </p>
          <p className="text-[10px] text-stone-500 truncate" title={campaignSummaryLabel}>
            {campaignSummaryLabel}
          </p>
        </div>
      </div>

      {/* RECHART COLLECTIONS */}
      <div className="bg-white dark:bg-stone-900 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-xl space-y-3 sm:space-y-4 hover:border-amber-400 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-devotional-maroon dark:text-amber-400 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-devotional-saffron" /> {periodTitle}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Total ({chartPeriod.toLowerCase()}):{' '}
              <span className="font-bold text-stone-800 dark:text-amber-300">
                ₹{periodTotal.toLocaleString('en-IN')}
              </span>
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-stone-100 dark:bg-stone-800 p-1 border border-stone-200 dark:border-stone-700 self-start sm:self-auto">
            {(['WEEKLY', 'MONTHLY', 'YEARLY'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setChartPeriod(period)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  chartPeriod === period
                    ? 'bg-gradient-to-r from-devotional-maroon to-amber-700 text-amber-200 shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-devotional-maroon dark:hover:text-amber-300'
                }`}
              >
                {period === 'WEEKLY' ? 'Weekly' : period === 'MONTHLY' ? 'Monthly' : 'Yearly'}
              </button>
            ))}
          </div>
        </div>
        <div className="h-52 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={salesData}>
              <XAxis dataKey="label" stroke="#A8A29E" fontSize={11} />
              <YAxis stroke="#A8A29E" fontSize={11} />
              <Tooltip
                cursor={{ fill: 'rgba(212, 175, 55, 0.12)', radius: 8 }}
                formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Collection']}
                contentStyle={{ backgroundColor: '#1C1917', borderColor: '#D4AF37', color: '#FFF', borderRadius: '12px' }}
                labelStyle={{ color: '#FEF3C7', fontWeight: 700 }}
                itemStyle={{ color: '#FCD34D' }}
              />
              <Bar dataKey="total" fill="#E06D29" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
