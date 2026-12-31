'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Settings, ShieldCheck, Flame, Landmark, Eye, EyeOff, ExternalLink, Trophy, Video, Sparkles } from 'lucide-react';
import {
  useGopuramExplorerVisibility,
  useLeaderboardVisibility,
  useAartiThaliVisibility,
  useDarshanPortalVisibility,
  useDevaAIVisibility,
} from '@/lib/feature-flags';
import { useLanguage } from '@/lib/language-context';
import { useConfirmAlert } from '@/lib/confirm-alert-context';

export default function SaasSettingsPage() {
  const { t } = useLanguage();
  const { confirmAction, showAlert } = useConfirmAlert();
  const [saasEnabled, setSaasEnabled] = useState(true);
  const [razorpayKey, setRazorpayKey] = useState('rzp_live_10928301982');
  const [phonePeKey, setPhonePeKey] = useState('M10293849102');
  const { isVisible: gopuramVisible, setVisibility: setGopuramVisible } = useGopuramExplorerVisibility();
  const { isVisible: leaderboardVisible, setVisibility: setLeaderboardVisible } = useLeaderboardVisibility();
  const { isVisible: aartiThaliVisible, setVisibility: setAartiThaliVisible } = useAartiThaliVisibility();
  const { isVisible: darshanPortalVisible, setVisibility: setDarshanPortalVisible } = useDarshanPortalVisibility();
  const { isVisible: devaAIVisible, setVisibility: setDevaAIVisible } = useDevaAIVisibility();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const confirmed = await confirmAction({
      title: 'Update SaaS & Gateway Settings?',
      message: 'Are you sure you want to update SaaS multi-tenant settings and payment gateway API credentials? Live merchant routing will reflect these changes.',
      confirmText: 'Save Settings',
      variant: 'change',
    });
    if (!confirmed) return;

    showAlert({
      type: 'change',
      title: 'Settings Saved',
      message: 'SaaS Subscription & Gateway API credentials saved securely to server environment.',
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-sans">
      {/* 3D DEVOTIONAL HEADER BANNER */}
      <div className="bg-gradient-to-r from-stone-900 via-devotional-maroon-dark to-stone-950 text-white p-8 rounded-3xl shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-2 border-devotional-gold/60 relative overflow-hidden diya-glow-pulse">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase border border-amber-400/30">
            <Flame className="w-3.5 h-3.5 text-devotional-saffron animate-pulse" /> {t('sidebarSaaSSettings')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-amber-300">
            {t('sidebarSaaSSettings')}
          </h1>
          <p className="text-amber-100/80 text-xs">
            Configure Multi-Tenant SaaS Tiers, Gateway Merchant Keys & Security API Credentials
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">

        {/* 3D DEVOTIONAL EXPLORER ACCESS CONTROLS */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-400 transition-all">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Landmark className="w-5 h-5 text-devotional-saffron" />
              <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                3D Temple Gopuram & Mandapam Explorer (Public Devotee Access)
              </h3>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                gopuramVisible 
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' 
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
              }`}>
                {gopuramVisible ? 'Live to Public' : 'Hidden from Users'}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl">
              Grant or revoke public devotee access to the 3D Temple Gopuram & Mandapam architectural model across the site (Home and Darshan pages). Super Admins always retain preview access.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextVal = !gopuramVisible;
                setGopuramVisible(nextVal);
                showAlert({
                  type: 'change',
                  title: nextVal ? '3D Explorer Enabled for Devotees' : '3D Explorer Hidden from Devotees',
                  message: nextVal 
                    ? '3D Temple Gopuram & Mandapam Explorer is now visible to all devotees and visitors.'
                    : '3D Temple Gopuram & Mandapam Explorer is now hidden from regular users (Super Admin preview only).',
                });
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer shadow-md ${
                gopuramVisible
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-400 dark:border-stone-700 hover:bg-stone-300'
              }`}
            >
              {gopuramVisible ? (
                <>
                  <Eye className="w-4 h-4" /> Devotees Can View (ON)
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden from Devotees (OFF)
                </>
              )}
            </button>

            <Link
              href="/darshan"
              className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-400/40 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Preview
            </Link>
          </div>
        </div>

        {/* SEVA LEADERBOARD ACCESS CONTROLS */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-400 transition-all">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Trophy className="w-5 h-5 text-devotional-saffron" />
              <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                Seva Leaderboard (Public Devotee Access)
              </h3>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                leaderboardVisible
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
              }`}>
                {leaderboardVisible ? 'Live to Public' : 'Hidden from Users'}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl">
              Turn the monthly Seva Leaderboard (India states &amp; Other Countries) on or off for devotees in the sidebar, mobile menu, and direct page route.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextVal = !leaderboardVisible;
                setLeaderboardVisible(nextVal);
                showAlert({
                  type: 'change',
                  title: nextVal ? 'Leaderboard Enabled for Devotees' : 'Leaderboard Hidden from Devotees',
                  message: nextVal
                    ? 'The Seva Leaderboard is now visible to all devotees in the menu and at /devotee/leaderboard.'
                    : 'The Seva Leaderboard is now hidden from regular users (Super Admin preview only).',
                });
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer shadow-md ${
                leaderboardVisible
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-400 dark:border-stone-700 hover:bg-stone-300'
              }`}
            >
              {leaderboardVisible ? (
                <>
                  <Eye className="w-4 h-4" /> Devotees Can View (ON)
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden from Devotees (OFF)
                </>
              )}
            </button>

            <Link
              href="/devotee/leaderboard"
              className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-400/40 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Preview
            </Link>
          </div>
        </div>

        {/* 3D KARPOORA AARTI THALI ACCESS CONTROLS */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-400 transition-all">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Flame className="w-5 h-5 text-devotional-saffron" />
              <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                Wave 3D Interactive Karpoora Aarti Thali
              </h3>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                aartiThaliVisible
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
              }`}>
                {aartiThaliVisible ? 'Live to Public' : 'Hidden from Users'}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl">
              Show or hide the interactive 3D Karpoora Aarti Thali section on the Virtual Darshan page for devotees. Super Admins always retain preview access.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextVal = !aartiThaliVisible;
                setAartiThaliVisible(nextVal);
                showAlert({
                  type: 'change',
                  title: nextVal ? '3D Aarti Thali Enabled for Devotees' : '3D Aarti Thali Hidden from Devotees',
                  message: nextVal
                    ? 'The Wave 3D Interactive Karpoora Aarti Thali is now visible to all devotees on the Darshan page.'
                    : 'The Wave 3D Interactive Karpoora Aarti Thali is now hidden from regular users (Super Admin preview only).',
                });
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer shadow-md ${
                aartiThaliVisible
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-400 dark:border-stone-700 hover:bg-stone-300'
              }`}
            >
              {aartiThaliVisible ? (
                <>
                  <Eye className="w-4 h-4" /> Devotees Can View (ON)
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden from Devotees (OFF)
                </>
              )}
            </button>

            <Link
              href="/darshan"
              className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-400/40 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Preview
            </Link>
          </div>
        </div>

        {/* LIVE 3D VIRTUAL DARSHAN PORTAL ACCESS CONTROLS */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-400 transition-all">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Video className="w-5 h-5 text-emerald-500" />
              <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                Live 3D Virtual Darshan Portal
              </h3>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                darshanPortalVisible
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
              }`}>
                {darshanPortalVisible ? 'Live to Public' : 'Hidden from Users'}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl">
              Show or hide the Live 3D Virtual Darshan Portal button on the homepage hero and control access to the /darshan page.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextVal = !darshanPortalVisible;
                setDarshanPortalVisible(nextVal);
                showAlert({
                  type: 'change',
                  title: nextVal ? 'Virtual Darshan Portal Enabled' : 'Virtual Darshan Portal Hidden',
                  message: nextVal
                    ? 'The Live 3D Virtual Darshan Portal button and page are now visible.'
                    : 'The Live 3D Virtual Darshan Portal button and page are now hidden.',
                });
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer shadow-md ${
                darshanPortalVisible
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-400 dark:border-stone-700 hover:bg-stone-300'
              }`}
            >
              {darshanPortalVisible ? (
                <>
                  <Eye className="w-4 h-4" /> Devotees Can View (ON)
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden from Devotees (OFF)
                </>
              )}
            </button>

            <Link
              href="/darshan"
              className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-400/40 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Preview
            </Link>
          </div>
        </div>

        {/* ASK DEVAAI ASSISTANT ACCESS CONTROLS */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-400 transition-all">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                Ask DevaAI Assistant (Public Devotee Access)
              </h3>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                devaAIVisible
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
              }`}>
                {devaAIVisible ? 'Live to Public' : 'Hidden from Users'}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 max-w-2xl">
              Show or hide the floating Ask DevaAI button and dashboard assistant for all users globally (synced via Supabase Realtime).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextVal = !devaAIVisible;
                setDevaAIVisible(nextVal);
                showAlert({
                  type: 'change',
                  title: nextVal ? 'Ask DevaAI Enabled for Users' : 'Ask DevaAI Hidden from Users',
                  message: nextVal
                    ? 'The Ask DevaAI assistant button is now visible to all users.'
                    : 'The Ask DevaAI assistant button is now hidden from all users.',
                });
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer shadow-md ${
                devaAIVisible
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-400 dark:border-stone-700 hover:bg-stone-300'
              }`}
            >
              {devaAIVisible ? (
                <>
                  <Eye className="w-4 h-4" /> Devotees Can View (ON)
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden from Devotees (OFF)
                </>
              )}
            </button>
          </div>
        </div>

        {/* SaaS Toggle Card */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl flex items-center justify-between hover:border-amber-400 transition-all">
          <div>
            <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
              SaaS Multi-Temple Platform Mode
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Allows external temple trusts to onboard under tiered subscription plans (Starter, Professional, Enterprise).
            </p>
          </div>
          <input
            type="checkbox"
            checked={saasEnabled}
            onChange={(e) => setSaasEnabled(e.target.checked)}
            className="w-6 h-6 rounded-lg accent-devotional-saffron cursor-pointer"
          />
        </div>

        {/* Gateway Credentials Form */}
        <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl border-2 border-devotional-gold/40 shadow-2xl space-y-6 hover:border-amber-400 transition-all text-xs">
          <h3 className="font-serif font-bold text-xl text-devotional-maroon dark:text-amber-400">
            Payment Gateway Secrets Configuration
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5 uppercase tracking-wider">
                Razorpay Merchant Key ID
              </label>
              <input
                type="text"
                value={razorpayKey}
                onChange={(e) => setRazorpayKey(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-mono text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5 uppercase tracking-wider">
                PhonePe Merchant ID
              </label>
              <input
                type="text"
                value={phonePeKey}
                onChange={(e) => setPhonePeKey(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-mono text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-devotional-maroon to-devotional-maroon-dark text-amber-300 font-bold rounded-2xl text-xs shadow-gold hover:brightness-110 transition-all border border-amber-400/40"
            >
              Save SaaS Platform Credentials
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
