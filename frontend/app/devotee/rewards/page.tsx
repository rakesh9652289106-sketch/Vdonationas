'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Sparkles,
  ShieldCheck,
  Heart,
  Share2,
  CheckCircle2,
  Lock,
  ChevronRight,
  Flame,
  Star,
} from 'lucide-react';
import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { devoteeService, donationsService } from '@/lib/supabase-service';

interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  date?: string;
}

export default function DevoteeRewardsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const devoteeDisplayName = user?.fullName || (typeof window !== 'undefined' ? localStorage.getItem('vdonations_devotee_name') || 'Sri Vasavi Devotee' : 'Sri Vasavi Devotee');
  const devoteeGotram = user?.gotram || (typeof window !== 'undefined' ? localStorage.getItem('vdonations_selected_gotram') || '' : '');
  const [copied, setCopied] = useState(false);
  const [totalDonated, setTotalDonated] = useState(0);
  const [donationsCount, setDonationsCount] = useState(0);
  const [hasActiveAutopay, setHasActiveAutopay] = useState(false);

  React.useEffect(() => {
    let active = true;
    if (!user?.id || user.isGuest) {
      setTotalDonated(0);
      setDonationsCount(0);
      setHasActiveAutopay(false);
      return;
    }

    donationsService
      .getDevoteeDonations(user.id)
      .then((dons) => {
        if (!active) return;
        const verified = (dons || []).filter((d: any) =>
          ['SUCCESS', 'PAID', 'VERIFIED'].includes(String(d.status || '').toUpperCase())
        );
        setDonationsCount(verified.length);
        const sum = verified.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
        setTotalDonated(sum);
      })
      .catch(() => {
        if (active) {
          setDonationsCount(0);
          setTotalDonated(0);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  // Devotee Reward Metrics computed strictly from real verified donations
  let currentTier: string | null = null;
  let nextTier = 'Bronze Seva Patron';
  let nextTierTarget = 100;

  if (totalDonated >= 100000) {
    currentTier = 'Mahadana Patron';
    nextTier = 'Parampara Supreme Patron';
    nextTierTarget = 250000;
  } else if (totalDonated >= 50000) {
    currentTier = 'Diamond Seva Patron';
    nextTier = 'Mahadana Patron';
    nextTierTarget = 100000;
  } else if (totalDonated >= 10000) {
    currentTier = 'Gold Seva Patron';
    nextTier = 'Diamond Seva Patron';
    nextTierTarget = 50000;
  } else if (totalDonated >= 1000) {
    currentTier = 'Silver Seva Patron';
    nextTier = 'Gold Seva Patron';
    nextTierTarget = 10000;
  } else if (totalDonated >= 100) {
    currentTier = 'Bronze Seva Patron';
    nextTier = 'Silver Seva Patron';
    nextTierTarget = 1000;
  }

  const progressPercent =
    totalDonated <= 0 ? 0 : Math.min(100, Math.round((totalDonated / nextTierTarget) * 100));
  const remaining = Math.max(nextTierTarget - totalDonated, 0);

  const badges: Badge[] = [
    {
      id: 'first_seva',
      title: 'First Seva',
      description: 'Offered your very first verified digital seva at Sri Vasavi Matha',
      icon: '🌟',
      unlocked: donationsCount >= 1,
    },
    {
      id: 'annadanam_108',
      title: '108 Annadanam',
      description: 'Sponsored over ₹10,000 in sacred Annadanam offerings for devotees',
      icon: '🪔',
      unlocked: totalDonated >= 10000,
    },
    {
      id: 'autopay_sustainer',
      title: 'AutoPay Sustainer',
      description: 'Maintained continuous monthly Nitya Seva AutoPay',
      icon: '🔄',
      unlocked: hasActiveAutopay,
    },
    {
      id: 'matha_pilgrim',
      title: 'Matha Pilgrim',
      description: 'Supported registered Vasavi Matha shrines totaling ₹25,000+',
      icon: '🛕',
      unlocked: totalDonated >= 25000,
    },
    {
      id: 'mahadana_patron',
      title: 'Mahadana Patron',
      description: 'Conferred for contributing over ₹1,00,000 to temple sanctum',
      icon: '👑',
      unlocked: totalDonated >= 100000,
    },
  ];

  const handleShare = () => {
    const shareText = `Proud to be recognized as a ${currentTier} at Sri Vasavi Kanyaka Parameswari Matha, Penugonda! Blessed to offer continuous seva 🙏`;
    if (typeof window !== 'undefined') {
      if (navigator.share) {
        navigator.share({
          title: 'Sri Vasavi Matha Seva Patron',
          text: shareText,
          url: window.location.origin,
        }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto font-sans px-0 sm:px-2">
      {/* 3D DEVOTIONAL HEADER BANNER */}
      <div className="bg-gradient-to-r from-devotional-maroon via-devotional-maroon-dark to-stone-950 text-white p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-devotional-gold/40 relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase border border-amber-400/30">
            <Flame className="w-3.5 h-3.5 text-devotional-saffron animate-pulse" /> Sacred Recognition
          </div>
          <h1 className="text-lg sm:text-2xl md:text-3xl font-serif font-bold text-amber-300 leading-snug">
            Devotee Rewards & Honors
          </h1>
          <p className="text-amber-100/80 text-xs">
            Celebrating your blessed devotion, continuous seva, and sacred contributions
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-devotional-saffron via-amber-400 to-amber-500 text-stone-950 font-bold text-xs shadow-gold hover:brightness-110 active-press transition-all flex items-center gap-1.5 border border-amber-300 shrink-0 relative z-10"
        >
          <Share2 className="w-4 h-4 text-devotional-maroon" />
          {copied ? 'Copied' : 'Share'}
        </button>
      </div>

      {/* DEVOTEE STATUS CARD WITH 3D MEDAL */}
      <div className="bg-gradient-to-br from-amber-500/10 via-white to-amber-100/30 dark:from-stone-900 dark:via-stone-900 dark:to-amber-950/20 p-6 sm:p-8 rounded-3xl border-2 border-devotional-gold/50 shadow-xl relative overflow-hidden space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          {/* 3D Medal Representation */}
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 p-1 shadow-2xl shrink-0 flex items-center justify-center border-2 border-amber-200">
            <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex flex-col items-center justify-center text-white shadow-inner">
              <span className="text-3xl filter drop-shadow">🥇</span>
              <span className="text-[9px] font-serif font-black tracking-widest uppercase text-stone-900 mt-0.5">
                GOLD
              </span>
            </div>
          </div>

          <div className="space-y-1.5 flex-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-devotional-maroon dark:text-amber-400 text-[10px] font-bold uppercase tracking-wider border border-amber-300/60">
              <Sparkles className="w-3 h-3 text-amber-500" /> Devotee Rank
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-stone-100">
              {devoteeDisplayName}
            </h2>
            <div className="flex items-center gap-2">
              <p className="text-sm font-serif font-bold text-devotional-maroon dark:text-amber-400">
                {currentTier}
              </p>
              {devoteeGotram && (
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-300/60">
                  🪔 {devoteeGotram} Gotram
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500">
              Total Seva Contribution:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-serif text-sm">
                ₹{totalDonated.toLocaleString('en-IN')}
              </strong>
            </p>
          </div>

          <Link
            href="/donate"
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-xs shadow-gold hover:brightness-110 active-press transition-all shrink-0"
          >
            Donate
          </Link>
        </div>

        {/* TIER PROGRESSION BAR */}
        <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-stone-600 dark:text-stone-400">
              Next Tier: <strong className="text-devotional-maroon dark:text-amber-400">{nextTier}</strong>
            </span>
            <span className="text-stone-500">
              ₹{remaining.toLocaleString('en-IN')} more to reach {nextTier}
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden relative">
            <div
              className="h-full bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-400 rounded-full transition-all duration-700 shadow-sm"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex justify-between text-[10px] text-stone-400 font-mono">
            <span>₹{totalDonated.toLocaleString('en-IN')} (Current)</span>
            <span>₹{nextTierTarget.toLocaleString('en-IN')} (Target)</span>
          </div>
        </div>
      </div>

      {/* 3D BADGES GRID */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-bold text-lg text-devotional-maroon dark:text-amber-400">
            Earned Devotional Badges
          </h3>
          <span className="text-xs text-stone-500 font-medium">
            {badges.filter((b) => b.unlocked).length} of {badges.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-4 rounded-2xl border transition-all ${
                badge.unlocked
                  ? 'bg-white dark:bg-stone-900 border-devotional-gold/40 shadow-sm hover:border-amber-400'
                  : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 opacity-60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-sm ${
                    badge.unlocked
                      ? 'bg-amber-100 dark:bg-amber-950/80 border border-amber-300'
                      : 'bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700'
                  }`}
                >
                  {badge.icon}
                </div>

                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-serif font-bold text-xs text-stone-900 dark:text-stone-100 truncate">
                      {badge.title}
                    </h4>
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight line-clamp-2">
                    {badge.description}
                  </p>
                  {badge.unlocked && badge.date && (
                    <p className="text-[10px] text-amber-700 dark:text-amber-400 font-mono font-medium pt-1">
                      Conferred {badge.date}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
