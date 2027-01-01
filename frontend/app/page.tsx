'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DevaAIAssistantModal from '@/components/DevaAIAssistantModal';
import VasaviGoddess3DCanvas from '@/components/3d/VasaviGoddess3DCanvas';
import VasaviDonationCard3D from '@/components/3d/VasaviDonationCard3D';
import SevaCategoryCard3D from '@/components/3d/SevaCategoryCard3D';
import AryaVysyaHeritage3D from '@/components/3d/AryaVysyaHeritage3D';
import Medal3DCard from '@/components/3d/Medal3DCard';
import InteractiveTempleMap3D from '@/components/3d/InteractiveTempleMap3D';
import MedalDetailModal from '@/components/3d/MedalDetailModal';
import VasaviVirtualDarshanModal from '@/components/3d/VasaviVirtualDarshanModal';
import NavagrahaYantra3D from '@/components/3d/NavagrahaYantra3D';
const TempleGopuram3D = dynamic(
  () => import('@/components/3d/TempleGopuram3D'),
  { ssr: false }
);
import PanchangamCalculator from '@/components/devotional/PanchangamCalculator';
import MobileHomeScreen from '@/components/mobile/MobileHomeScreen';
import { MEDAL_TIERS, MedalTier, calculateDevoteeMedals } from '@/lib/medals';
import { MOCK_DONATIONS } from '@/lib/mock-data';
import { useLanguage } from '@/lib/language-context';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import { useAuth } from '@/lib/auth-context';
import { useDarshanPortalVisibility, useDevaAIVisibility } from '@/lib/feature-flags';
import { getInitiatives } from '@/lib/initiatives-data';
import { adminService } from '@/lib/supabase-service';
import {
  Heart,
  Sparkles,
  Flame,
  Award,
  Flower2,
  Video,
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated, login, exploreAsGuest } = useAuth();
  const { isVisible: darshanPortalVisible } = useDarshanPortalVisibility();
  const { isVisible: devaAIVisible } = useDevaAIVisibility();
  const { t } = useLanguage();
  const { showAlert } = useConfirmAlert();

  const [showDevaAI, setShowDevaAI] = useState(false);
  const [selectedMedal, setSelectedMedal] = useState<MedalTier | null>(null);
  const [showVirtualDarshan, setShowVirtualDarshan] = useState(false);
  const medalProgress = calculateDevoteeMedals(MOCK_DONATIONS);

  // Auth Guard: Devotee must be logged in to access the Home Page.
  // Unauthenticated users are redirected immediately to complete their Sankalpam or to /login.
  useEffect(() => {
    if (!isAuthenticated) {
      const hasPending = typeof window !== 'undefined' && !!localStorage.getItem('vdonations_pending_sankalpam');
      const target = hasPending ? '/sankalpam/gotram' : '/login';
      router.replace(target);

      // Instant fallback to ensure seamless redirect on initial site launch
      const timer = setTimeout(() => {
        if (typeof window !== 'undefined' && window.location.pathname === '/') {
          window.location.replace(target);
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, router]);

  // Live Database Stats
  const [dbStats, setDbStats] = useState<{
    totalDonors: number;
    totalRaised: number;
  }>({
    totalDonors: 120000,
    totalRaised: 48000000,
  });

  // Fetch live initiative & donation metrics from Supabase
  useEffect(() => {
    let isMounted = true;
    async function loadStats() {
      try {
        const [initiatives, metrics] = await Promise.all([
          getInitiatives({ status: 'PUBLISHED' }),
          adminService.getMetrics(),
        ]);

        if (initiatives && initiatives.length > 0) {
          const totalDonors = initiatives.reduce((acc: number, item: any) => acc + (Number(item.donor_count) || 0), 0);
          const totalRaised = initiatives.reduce((acc: number, item: any) => acc + (parseFloat(item.current_raised) || 0), 0);
          if (isMounted) {
            setDbStats({
              totalDonors: totalDonors > 0 ? totalDonors : (metrics.totalDonationsCount || 120000),
              totalRaised: totalRaised > 0 ? totalRaised : (metrics.totalCollection || 48000000),
            });
          }
        } else if (metrics && isMounted) {
          setDbStats({
            totalDonors: metrics.totalDonationsCount || 120000,
            totalRaised: metrics.totalCollection || 48000000,
          });
        }
      } catch (e) {
        // Fall back to curated stats
      }
    }
    loadStats();
    return () => {
      isMounted = false;
    };
  }, []);

  const sevaCategories = [
    {
      id: 'annadanam',
      icon: '🪔',
      title: t('catAnnadanamTitle'),
      subtitle: t('catAnnadanamSubtitle'),
      desc: t('catAnnadanamDesc'),
      amount: '₹1,001',
      rawAmount: 1001,
    },
    {
      id: 'pushpa',
      icon: '🌺',
      title: t('catPushpaTitle'),
      subtitle: t('catPushpaSubtitle'),
      desc: t('catPushpaDesc'),
      amount: '₹501',
      rawAmount: 501,
    },
    {
      id: 'matha',
      icon: '🛕',
      title: t('catMathaTitle'),
      subtitle: t('catMathaSubtitle'),
      desc: t('catMathaDesc'),
      amount: '₹5,001',
      rawAmount: 5001,
    },
    {
      id: 'pooja',
      icon: '📿',
      title: t('catPoojaTitle'),
      subtitle: t('catPoojaSubtitle'),
      desc: t('catPoojaDesc'),
      amount: '₹1,001',
      rawAmount: 1001,
    },
    {
      id: 'community',
      icon: '🏛️',
      title: t('catCommunityTitle'),
      subtitle: t('catCommunitySubtitle'),
      desc: t('catCommunityDesc'),
      amount: '₹10,001',
      rawAmount: 10001,
    },
    {
      id: 'education',
      icon: '📚',
      title: t('catEducationTitle'),
      subtitle: t('catEducationSubtitle'),
      desc: t('catEducationDesc'),
      amount: '₹2,501',
      rawAmount: 2501,
    },
    {
      id: 'social',
      icon: '🏥',
      title: t('catSocialTitle'),
      subtitle: t('catSocialSubtitle'),
      desc: t('catSocialDesc'),
      amount: '₹5,001',
      rawAmount: 5001,
    },
  ];


  // ----------------------------------------------------------------------------
  // AUTH GUARD: Devotees must log in on /login before accessing the Home Page.
  // ----------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0a0502] flex flex-col items-center justify-center text-center p-6">
        <div className="w-16 h-16 rounded-full bg-amber-950/80 border border-amber-400/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(212,175,55,0.4)]">
          <Sparkles className="w-8 h-8 text-amber-400 animate-pulse" />
        </div>
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#f5d77f] mb-2">
          Devotee Login Required
        </h2>
        <p className="text-sm text-[#d1b896] max-w-md mb-6">
          Please sign in through the Royal Arched Login Gateway to enter the Sri Vasavi Devasthanam homepage.
        </p>
        <Link
          href="/login"
          className="px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-[#301103] font-serif font-bold text-sm shadow-[0_10px_25px_rgba(212,175,55,0.4)] hover:shadow-[0_15px_30px_rgba(212,175,55,0.6)] transition-all flex items-center gap-2"
        >
          <span>Go to Sacred Login Page</span>
          <span>➔</span>
        </Link>
      </div>
    );
  }

  // ----------------------------------------------------------------------------
  // STEP 2: POST-LOGIN HOMEPAGE (MATCHING USER SCREENSHOT EXACTLY)
  // Devotee sees this inner sacred sanctuary only after completion of login.
  // ----------------------------------------------------------------------------
  return (
    <>
      {/* NATIVE MOBILE APP HOME VIEW (< md) */}
      <div className="md:hidden">
        <MobileHomeScreen />
      </div>

      {/* DESKTOP FULL HOME EXPERIENCE (>= md) */}
      <div className="hidden md:block pb-16 bg-[#FAF7F2] dark:bg-stone-950 text-stone-900 dark:text-stone-100 font-sans">


        {/* 1. HERO SECTION (FULL-VIEWPORT ABOVE THE FOLD) */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#140608] via-[#1a080c] to-[#0c0304] text-white min-h-[calc(100vh-65px)] flex items-center py-8 md:py-10 border-b border-amber-500/20">
          {/* Subtle cosmic stardust grid */}
          <div 
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(#ffd778 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />

          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
              {/* Sacred Divine Presence Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-950/70 border border-amber-500/50 text-amber-300 text-xs font-serif font-bold uppercase tracking-wider shadow-[0_0_15px_rgba(245,214,133,0.15)]">
                <Flame className="w-4 h-4 text-amber-400 animate-pulse" /> SACRED DIVINE PRESENCE
              </div>

              {/* Grand Main Title */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold text-[#f5d77f] leading-[1.15] tracking-tight drop-shadow-md">
                Sri Vasavi Kanyaka Parameswari Matha, Penugonda
              </h1>

              {/* Subheading */}
              <p className="text-lg sm:text-xl text-[#f3d99e] font-serif italic font-medium">
                Seva • Dharma • Community • Devotion
              </p>

              {/* Devotional Description */}
              <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-xl mx-auto lg:mx-0">
                Offer your sacred contributions to the holy Penugonda Devasthanam. Transparent, 100% digital, 80G tax exempted devotional platform.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3.5 justify-center lg:justify-start pt-2">
                <a
                  href="#donate-section"
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-[#301103] font-serif font-bold text-sm shadow-[0_10px_25px_rgba(212,175,55,0.4)] hover:shadow-[0_15px_30px_rgba(212,175,55,0.6)] hover:-translate-y-0.5 transition-all flex items-center gap-2 active:scale-95"
                >
                  <Heart className="w-4 h-4 fill-[#301103] text-[#301103]" /> Offer Seva Now
                </a>
                {darshanPortalVisible && (
                  <Link
                    href="/darshan"
                    className="px-5 py-3.5 rounded-2xl bg-[#0e7456] hover:bg-[#128a67] text-white font-serif font-bold text-xs shadow-md transition-all flex items-center gap-2 border border-emerald-400/40 hover:scale-105 cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-emerald-200" /> Live 3D Virtual Darshan Portal
                  </Link>
                )}
              </div>

              {/* Quick Stats Bar */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-amber-400/20 text-center lg:text-left">
                <div>
                  <span className="text-2xl sm:text-3xl font-bold font-serif text-[#f5d77f] block">
                    {dbStats.totalRaised ? `₹${(dbStats.totalRaised / 10000000).toFixed(1)} Cr+` : '₹4.8 Cr+'}
                  </span>
                  <span className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                    TOTAL OFFERED
                  </span>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-bold font-serif text-[#f5d77f] block">100%</span>
                  <span className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                    100% VERIFIED TRUST
                  </span>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-bold font-serif text-[#f5d77f] block">
                    {dbStats.totalDonors ? `${(dbStats.totalDonors / 1000).toFixed(1)}K+` : '1.2L+'}
                  </span>
                  <span className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                    SACRED DEVOTEES
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: WebGL 3D Goddess Presentation Canvas with Glowing Golden Border */}
            <div className="lg:col-span-6 relative flex justify-center">
              <div className="w-full max-w-lg aspect-square bg-gradient-to-b from-[#160608] via-[#240a10] to-[#120406] rounded-3xl p-1 border-4 border-amber-400/85 shadow-[0_25px_90px_rgba(212,175,55,0.45),0_0_50px_rgba(212,175,55,0.25)] relative overflow-hidden">
                <div className="absolute top-4 left-4 z-20 px-3 py-1 rounded-full bg-amber-950/85 backdrop-blur-md border border-amber-400/60 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-gold">
                  <Sparkles className="w-3 h-3 text-amber-400" /> SACRED DIVINE PRESENCE
                </div>

                <VasaviGoddess3DCanvas className="w-full h-full" />
              </div>
            </div>
          </div>
        </section>

        {/* DESKTOP STICKY SECTION QUICK-JUMP BAR */}
        <nav
          aria-label="Sanctuary Sections"
          className="sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-stone-950/95 backdrop-blur-md border-b border-amber-300/40 dark:border-stone-800 shadow-xs"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { href: '#donate-section', label: '🪔 Swarna Hundi' },
              { href: '#panchangam-section', label: '📅 Panchangam' },
              { href: '#seva-categories', label: '🌺 Seva Offerings' },
              { href: '#navagraha-section', label: '🪐 Navagraha 3D' },
              { href: '#gopuram-section', label: '🛕 Temple 3D' },
              { href: '#heritage-section', label: '📜 Arya Vysya Heritage' },
              { href: '#medals-section', label: '🏅 Medals' },
              { href: '#shrines-section', label: '🗺️ Shrines' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-white dark:bg-stone-900 border border-amber-300/60 dark:border-stone-700 text-devotional-maroon dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-stone-800 hover:border-devotional-gold transition-all shadow-2xs"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>

        {/* 2. INNER SACRED SANCTUM & SEVAS CONTINUATION */}
        <div id="interactive-sections" className="divide-y divide-amber-200/50 dark:divide-stone-800/70">
          {/* 2.1 RAISED 3D GOLD DONATION CARD & SWARNA HUNDI */}
          <section id="donate-section" className="scroll-section scroll-mt-16 py-8 lg:py-10 bg-[#FAF7F2] dark:bg-stone-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
              <div className="text-center space-y-1 max-w-2xl mx-auto">
                <span className="inline-flex items-center gap-1.5 text-devotional-saffron text-xs font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-devotional-saffron animate-pulse" /> {t('sevaHeaderBadge')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                  {t('sevaHeaderTitle')}
                </h2>
              </div>

              <VasaviDonationCard3D />
            </div>
          </section>

          {/* 2.2 SMART DAILY PANCHANGAM & MUHURTHAM CALCULATOR */}
          <section id="panchangam-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-white/75 dark:bg-stone-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <PanchangamCalculator />
            </div>
          </section>

          {/* 2.3 7 PREMIUM 3D PERSPECTIVE SEVA CATEGORIES (Balanced 3x2 + Full-Width Featured) */}
          <section id="seva-categories" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-[#FAF7F2] dark:bg-stone-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center space-y-2 max-w-2xl mx-auto">
                <span className="inline-flex items-center gap-1 text-devotional-saffron text-xs font-bold uppercase tracking-wider">
                  <Flower2 className="w-4 h-4" /> {t('sacredSevaHeader')}
                </span>
                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                  {t('chooseDevotionalService')}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {sevaCategories.slice(0, 6).map((cat) => (
                  <SevaCategoryCard3D
                    key={cat.id}
                    icon={cat.icon}
                    title={cat.title}
                    subtitle={cat.subtitle}
                    desc={cat.desc}
                    amount={cat.amount}
                    href={`/donate?seva=${cat.id}&amount=${cat.rawAmount}`}
                    onSelect={() => {
                      router.push(`/donate?seva=${cat.id}&amount=${cat.rawAmount}`);
                    }}
                  />
                ))}
                {sevaCategories[6] && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <SevaCategoryCard3D
                      icon={sevaCategories[6].icon}
                      title={sevaCategories[6].title}
                      subtitle={sevaCategories[6].subtitle}
                      desc={sevaCategories[6].desc}
                      amount={sevaCategories[6].amount}
                      href={`/donate?seva=${sevaCategories[6].id}&amount=${sevaCategories[6].rawAmount}`}
                      onSelect={() => {
                        router.push(`/donate?seva=${sevaCategories[6].id}&amount=${sevaCategories[6].rawAmount}`);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 2.4 3D INTERACTIVE NAVAGRAHA PLANETARY CHAKRA */}
          <section id="navagraha-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-white/75 dark:bg-stone-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <NavagrahaYantra3D />
            </div>
          </section>

          {/* 2.5 3D TEMPLE GOPURAM ARCHITECTURE EXPLORER */}
          <section id="gopuram-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-[#FAF7F2] dark:bg-stone-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <TempleGopuram3D />
            </div>
          </section>

          {/* 2.6 ARYA VYSYA HERITAGE 3D EXPERIENCE */}
          <section id="heritage-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-white/75 dark:bg-stone-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <AryaVysyaHeritage3D />
            </div>
          </section>

          {/* 2.7 3D DEVOTEE MEDAL SYSTEM SHOWCASE */}
          <section id="medals-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-[#FAF7F2] dark:bg-stone-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center space-y-2 max-w-2xl mx-auto">
                <span className="inline-flex items-center gap-1 text-devotional-saffron text-xs font-bold uppercase tracking-wider">
                  <Award className="w-4 h-4" /> SACRED SEVA MILESTONES
                </span>
                <h2 className="text-3xl sm:text-4xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                  3D Devotee Medal & Achievement System
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {MEDAL_TIERS.map((tier) => (
                  <Medal3DCard
                    key={tier.id}
                    tier={tier}
                    isUnlocked={medalProgress.lifetimeSuccessfulTotal >= tier.minAmount}
                    userTotalDonated={medalProgress.lifetimeSuccessfulTotal}
                    onClick={() => setSelectedMedal(tier)}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* 2.8 INTERACTIVE 3D TEMPLE NETWORK MAP */}
          <section id="shrines-section" className="scroll-section scroll-mt-16 py-12 lg:py-14 bg-white/75 dark:bg-stone-900/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <InteractiveTempleMap3D />
            </div>
          </section>
        </div>
      </div>

      {/* Modal Dialogs */}
      {selectedMedal && (
        <MedalDetailModal
          tier={selectedMedal}
          isUnlocked={medalProgress.lifetimeSuccessfulTotal >= selectedMedal.minAmount}
          userTotalDonated={medalProgress.lifetimeSuccessfulTotal}
          donationCount={medalProgress.successfulDonationCount}
          templesCount={medalProgress.supportedTemplesCount}
          onClose={() => setSelectedMedal(null)}
        />
      )}

      {showVirtualDarshan && (
        <VasaviVirtualDarshanModal onClose={() => setShowVirtualDarshan(false)} />
      )}

      {devaAIVisible && showDevaAI && (
        <DevaAIAssistantModal isOpen={showDevaAI} onClose={() => setShowDevaAI(false)} />
      )}
    </>
  );
}
