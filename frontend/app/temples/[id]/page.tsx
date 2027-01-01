'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { MOCK_TEMPLES } from '@/lib/mock-data';
import { templeService } from '@/lib/supabase-service';
import { Temple } from '@/lib/types';
import {
  ArrowLeft,
  Building2,
  Clock,
  Globe,
  Heart,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export default function TempleDetailPage() {
  const params = useParams();
  const rawId = typeof params?.id === 'string' ? decodeURIComponent(params.id) : '';

  const [temple, setTemple] = useState<Temple | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadTemple() {
      if (!rawId) {
        if (isMounted) setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const live = await templeService.getTempleById(rawId);
        if (isMounted && live) {
          setTemple(live);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn('[TempleDetail] Failed to load live temple from Supabase:', err);
      }

      // Fallback to mock data matching id or code
      const normalized = rawId.toLowerCase();
      const mockMatch = MOCK_TEMPLES.find(
        (t) =>
          t.id.toLowerCase() === normalized ||
          t.code.toLowerCase() === normalized ||
          (normalized === 'tpl-vasavi-01' && t.code === 'TPL-VASAVI-001')
      );

      if (isMounted) {
        setTemple(mockMatch || null);
        setLoading(false);
      }
    }

    loadTemple();
    return () => {
      isMounted = false;
    };
  }, [rawId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 animate-pulse">
        <div className="h-5 w-36 bg-stone-200 dark:bg-stone-800 rounded-lg" />
        <div className="h-64 sm:h-80 w-full bg-stone-200 dark:bg-stone-800 rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-56 bg-stone-200 dark:bg-stone-800 rounded-3xl" />
          <div className="lg:col-span-5 h-56 bg-stone-200 dark:bg-stone-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!temple || (temple.isActive === false && (temple.code || '').toUpperCase() !== 'TPL-VASAVI-001')) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center">
          <Building2 className="w-8 h-8 text-devotional-maroon dark:text-amber-400" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
            {temple ? 'Temple Currently Unavailable' : 'Temple Shrine Not Found'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
            {temple
              ? 'This temple shrine is currently hidden by the administrator. Please check back later.'
              : `We couldn't locate a verified shrine matching ${rawId || 'this ID'}. It may have been moved or updated.`}
          </p>
        </div>
        <Link
          href="/temples"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-devotional-maroon text-amber-200 font-bold text-sm hover:brightness-110 transition-all shadow-md"
        >
          <ArrowLeft className="w-4 h-4" /> Explore Verified Temples
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Breadcrumb Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/temples"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-devotional-maroon dark:text-amber-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Sacred Temples
        </Link>
        <span className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-mono text-[11px] font-semibold border border-stone-200 dark:border-stone-700">
          {temple.code}
        </span>
      </div>

      {/* Hero Shrine Banner */}
      <section className="relative rounded-3xl overflow-hidden shadow-xl border border-amber-500/30 bg-stone-900">
        <div className="relative h-64 sm:h-80 lg:h-96 w-full">
          <img
            src={temple.bannerUrl}
            alt={temple.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

          {/* Status Badges */}
          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {temple.verificationStatus || 'VERIFIED'} SHRINE
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 text-[11px] font-bold backdrop-blur-md">
              80G Tax Eligible
            </span>
          </div>

          {/* Title & Location Overlay */}
          <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 text-white space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-amber-300 font-semibold">
              <Sparkles className="w-4 h-4 shrink-0" /> {temple.deity}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold leading-tight text-white">
              {temple.name}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-stone-200">
              <MapPin className="w-4 h-4 text-devotional-saffron shrink-0" />
              <span>
                {[temple.city, temple.state, temple.pinCode].filter(Boolean).join(', ')}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Overview & Heritage */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-stone-900 p-5 sm:p-7 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
            <h2 className="text-lg sm:text-xl font-serif font-bold text-devotional-maroon dark:text-amber-400 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-devotional-saffron" /> About This Devasthanam
            </h2>
            <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {temple.description ||
                'A revered sacred temple dedicated to preserving Vedic traditions, daily worship, Annadanam, and community welfare.'}
            </p>

            {temple.history && (
              <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-2">
                <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100">
                  Sacred History &amp; Heritage
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {temple.history}
                </p>
              </div>
            )}
          </div>

          <div className="bg-amber-50/70 dark:bg-stone-900 p-5 sm:p-6 rounded-3xl border border-amber-300/60 dark:border-amber-700/40 space-y-3">
            <h3 className="text-sm font-bold text-devotional-maroon dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Trust &amp; 80G Exemption Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div>
                <span className="block text-[11px] uppercase font-bold text-stone-500">
                  Managing Trust
                </span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  {temple.trustName || `${temple.name} Trust`}
                </span>
              </div>
              {temple.registrationNo && (
                <div>
                  <span className="block text-[11px] uppercase font-bold text-stone-500">
                    Registration No
                  </span>
                  <span className="font-mono font-semibold text-stone-800 dark:text-stone-200">
                    {temple.registrationNo}
                  </span>
                </div>
              )}
              <div className="sm:col-span-2">
                <span className="block text-[11px] uppercase font-bold text-stone-500">
                  Tax Benefit Info
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {temple.taxBenefitInfo || '80G Eligible under IT Act 1961 (receipts issued only after verified payment).'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Timings, Contact & CTA */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
          <div className="bg-white dark:bg-stone-900 p-5 sm:p-7 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-5">
            <h2 className="text-lg font-serif font-bold text-devotional-maroon dark:text-amber-400">
              Visit &amp; Shrine Information
            </h2>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-devotional-saffron shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[11px] uppercase font-bold text-stone-500">
                    Darshan Timings
                  </span>
                  <span className="font-medium text-stone-800 dark:text-stone-200">
                    {temple.timings || '05:00 AM - 09:30 PM'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-devotional-saffron shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[11px] uppercase font-bold text-stone-500">
                    Address
                  </span>
                  <span className="font-medium text-stone-800 dark:text-stone-200">
                    {[temple.address, temple.city, temple.state, temple.pinCode]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              </div>

              {temple.contactPhone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-devotional-saffron shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] uppercase font-bold text-stone-500">
                      Phone
                    </span>
                    <a
                      href={`tel:${temple.contactPhone}`}
                      className="font-medium text-stone-800 dark:text-stone-200 hover:underline"
                    >
                      {temple.contactPhone}
                    </a>
                  </div>
                </div>
              )}

              {temple.contactEmail && (
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-devotional-saffron shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] uppercase font-bold text-stone-500">
                      Email
                    </span>
                    <a
                      href={`mailto:${temple.contactEmail}`}
                      className="font-medium text-stone-800 dark:text-stone-200 hover:underline break-all"
                    >
                      {temple.contactEmail}
                    </a>
                  </div>
                </div>
              )}

              {temple.website && (
                <div className="flex items-start gap-3">
                  <Globe className="w-4 h-4 text-devotional-saffron shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] uppercase font-bold text-stone-500">
                      Website
                    </span>
                    <a
                      href={temple.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-devotional-maroon dark:text-amber-400 hover:underline break-all"
                    >
                      {temple.website}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-2.5">
              <Link
                href={`/donate?templeId=${encodeURIComponent(temple.id)}`}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-sm text-center flex items-center justify-center gap-2 hover:brightness-110 shadow-gold transition-all"
              >
                <Heart className="w-4 h-4 fill-current" /> Offer Seva / Donate
              </Link>
              <Link
                href="/temples"
                className="w-full py-2.5 rounded-2xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 font-semibold text-xs text-center block hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
              >
                Browse All Temples
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
