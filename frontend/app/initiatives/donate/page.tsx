'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Clock,
  Globe,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Flame,
} from 'lucide-react';
import {
  Initiative,
  INITIATIVE_TYPE_LABELS,
  getInitiativeByCode,
  getInitiatives,
  isInitiativeVisibleToUsers,
  calculateSurplusAllocation,
} from '@/lib/initiatives-data';
import { paymentGatewayService } from '@/lib/supabase-service';
import { useAuth } from '@/lib/auth-context';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import { MAIN_COUNTRIES, INDIA_STATES } from '@/lib/locations';
import { GotraSelect } from '@/components/ui/VedicSelects';

const DEFAULT_TIERS = [102, 516, 1116, 2116, 5116, 10116];
const MIN_INITIATIVE_DONATION = 102;

const sanitizeMobile = (val?: string | null) => {
  if (!val) return '';
  const trimmed = val.trim();
  return trimmed.toUpperCase() === 'N/A' ? '' : trimmed;
};

function InitiativeDonateContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert } = useConfirmAlert();

  const initialId =
    searchParams.get('initiativeId') ||
    searchParams.get('id') ||
    searchParams.get('code') ||
    '';

  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>(initialId);
  const [initiative, setInitiative] = useState<Initiative | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [gatewayEnabled, setGatewayEnabled] = useState<boolean>(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Contribution state
  const [amount, setAmount] = useState<number>(MIN_INITIATIVE_DONATION);
  const [customAmount, setCustomAmount] = useState<string>('');

  // Donor details & geographic location
  const [donorName, setDonorName] = useState<string>('');
  const [donorEmail, setDonorEmail] = useState<string>('');
  const [donorPhone, setDonorPhone] = useState<string>('');
  const [donorCountry, setDonorCountry] = useState<string>('India');
  const [donorState, setDonorState] = useState<string>('Andhra Pradesh');
  const [donorCity, setDonorCity] = useState<string>('');
  const [donorGotram, setDonorGotram] = useState<string>('');
  const [donorSankethanamam, setDonorSankethanamam] = useState<string>('');
  const [donorPan, setDonorPan] = useState<string>('');
  const [dedicationMsg, setDedicationMsg] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);

  // Check payment gateway status (Razorpay stays hidden when enabled = false)
  useEffect(() => {
    let mounted = true;
    paymentGatewayService
      .isEnabled()
      .then((enabled) => {
        if (mounted) setGatewayEnabled(enabled);
      })
      .catch(() => {
        if (mounted) setGatewayEnabled(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Hydrate donor info cleanly (never prefill "N/A")
  useEffect(() => {
    if (user) {
      if (user.fullName) setDonorName(user.fullName);
      if (user.email) setDonorEmail(user.email);
      setDonorPhone(sanitizeMobile(user.mobile));
      if (user.gotram) setDonorGotram(user.gotram);
      if (user.sankethanamam) setDonorSankethanamam(user.sankethanamam);
    } else if (typeof window !== 'undefined') {
      setDonorName(localStorage.getItem('vdonations_devotee_name') || '');
      setDonorEmail(localStorage.getItem('vdonations_devotee_email') || '');
      setDonorPhone(sanitizeMobile(localStorage.getItem('vdonations_devotee_mobile')));
      setDonorGotram(localStorage.getItem('vdonations_selected_gotram') || '');
      setDonorSankethanamam(localStorage.getItem('vdonations_selected_sankethanamam') || '');
    }
  }, [user]);

  // Load target initiative & published catalog (for optional switcher)
  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const all = await getInitiatives({ status: 'PUBLISHED' });
        const visible = all.filter(isInitiativeVisibleToUsers);
        if (mounted) setInitiatives(visible);

        if (initialId) {
          const found = await getInitiativeByCode(initialId);
          if (mounted && found) {
            setInitiative(found);
            setSelectedCode(found.code);
            if (found.suggested_amounts && found.suggested_amounts.length > 0) {
              setAmount(found.suggested_amounts[0]);
            }
            setLoading(false);
            return;
          }
        }

        if (mounted && visible.length > 0) {
          setInitiative(visible[0]);
          setSelectedCode(visible[0].code);
          if (visible[0].suggested_amounts && visible[0].suggested_amounts.length > 0) {
            setAmount(visible[0].suggested_amounts[0]);
          }
        }
      } catch (err) {
        console.warn('[InitiativeDonate] Failed to load initiative:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [initialId]);

  const handleSelectInitiative = (code: string) => {
    setSelectedCode(code);
    const match = initiatives.find((i) => i.code === code);
    if (match) {
      setInitiative(match);
      if (match.suggested_amounts && match.suggested_amounts.length > 0) {
        setAmount(match.suggested_amounts[0]);
        setCustomAmount('');
      }
    }
  };

  const handleAmountPreset = (val: number) => {
    setAmount(val);
    setCustomAmount('');
  };

  const handleCustomAmount = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes('-')) return;
    setCustomAmount(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setAmount(parsed);
    } else if (val === '') {
      setAmount(MIN_INITIATIVE_DONATION);
    }
  };

  const isBelowMin = customAmount.trim() !== '' && (isNaN(parseInt(customAmount, 10)) || parseInt(customAmount, 10) < MIN_INITIATIVE_DONATION);

  const handleNextFromAmount = () => {
    if (amount < MIN_INITIATIVE_DONATION || isBelowMin) {
      showAlert({
        type: 'warning',
        title: 'Minimum Contribution is ₹102',
        message: `Please enter at least ₹${MIN_INITIATIVE_DONATION.toLocaleString('en-IN')} to continue.`,
      });
      return;
    }
    setStep(2);
  };

  const handleNextFromDetails = () => {
    if (!donorName.trim()) {
      showAlert({ type: 'warning', title: 'Full Name Required', message: 'Please enter your full name to continue.' });
      return;
    }
    if (!donorPhone.trim()) {
      showAlert({ type: 'warning', title: 'Mobile Number Required', message: 'Please enter your mobile number to continue.' });
      return;
    }
    if (!donorEmail.trim() || !donorEmail.includes('@')) {
      showAlert({ type: 'warning', title: 'Valid Email Required', message: 'Please enter a valid email address to continue.' });
      return;
    }
    if (!donorCity.trim()) {
      showAlert({ type: 'warning', title: 'City / Town Required', message: 'Please enter your city or town to continue.' });
      return;
    }
    setStep(3);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!initiative) return;

    if (step === 1) {
      handleNextFromAmount();
      return;
    }
    if (step === 2) {
      handleNextFromDetails();
      return;
    }

    if (amount < MIN_INITIATIVE_DONATION || isBelowMin) {
      showAlert({
        type: 'warning',
        title: 'Minimum Contribution is ₹102',
        message: `Please enter at least ₹${MIN_INITIATIVE_DONATION.toLocaleString('en-IN')} to contribute to this initiative.`,
      });
      setStep(1);
      return;
    }

    if (!gatewayEnabled) {
      showAlert({
        type: 'info',
        title: 'Online Payments Paused',
        message:
          'Online payment gateway is currently disabled while account activation is in progress. No payment has been charged and no receipt or certificate has been issued.',
      });
      return;
    }

    showAlert({
      type: 'info',
      title: 'Gateway Ready',
      message: 'Proceeding to verified payment checkout.',
    });
  };

  const typeConf = initiative
    ? INITIATIVE_TYPE_LABELS[initiative.initiative_type] || INITIATIVE_TYPE_LABELS.OTHER
    : INITIATIVE_TYPE_LABELS.OTHER;
  const pct =
    initiative && initiative.target_amount > 0
      ? Math.min(Math.round((initiative.current_raised / initiative.target_amount) * 100), 100)
      : 0;
  const tiers = (() => {
    const raw =
      initiative?.suggested_amounts && initiative.suggested_amounts.length > 0
        ? initiative.suggested_amounts.filter((v) => v >= MIN_INITIATIVE_DONATION)
        : DEFAULT_TIERS;
    const withMin = raw.includes(MIN_INITIATIVE_DONATION) ? raw : [MIN_INITIATIVE_DONATION, ...raw];
    return Array.from(new Set(withMin)).slice(0, 6);
  })();
  const minAllowedAmount = MIN_INITIATIVE_DONATION;
  const remainingNeeded = initiative
    ? Math.max(Number(initiative.target_amount || 0) - Number(initiative.current_raised || 0), 0)
    : 0;
  const allocationPlan =
    initiative && amount > 0
      ? calculateSurplusAllocation(initiative, amount, initiatives)
      : [];
  const hasSurplusRedirect = allocationPlan.some((s) => !s.isPrimary);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
        <div className="h-5 w-40 bg-stone-200 dark:bg-stone-800 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 bg-stone-200 dark:bg-stone-800 rounded-3xl" />
          <div className="lg:col-span-7 h-96 bg-stone-200 dark:bg-stone-800 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!initiative) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-devotional-maroon dark:text-amber-400" />
        </div>
        <h1 className="text-2xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
          Initiative Not Found
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Please select an active Sacred Initiative to contribute.
        </p>
        <Link
          href="/initiatives"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-devotional-maroon text-amber-200 text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Explore Initiatives
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-2.5 sm:px-6 lg:px-8 py-4 sm:py-8 pb-28 md:pb-16 font-sans space-y-5 sm:space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back();
            } else {
              router.push(`/initiatives/${encodeURIComponent(initiative.code)}/`);
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-devotional-maroon dark:text-amber-400 hover:underline cursor-pointer relative z-10 py-1 pr-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Initiative
        </button>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300/60 text-[11px] font-bold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" /> Direct Initiative Fund
        </span>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* LEFT: Initiative Showcase & Live Progress */}
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          <div className="bg-white dark:bg-stone-900 rounded-3xl overflow-hidden border border-devotional-gold/40 shadow-lg">
            <div className="relative h-52 sm:h-60 bg-stone-900">
              {initiative.cover_image ? (
                <img
                  src={initiative.cover_image}
                  alt={initiative.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#4A101D] to-stone-950 flex items-center justify-center text-4xl">
                  🛕
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-full bg-stone-950/85 text-amber-300 text-[10px] font-bold border border-amber-400/40 backdrop-blur-sm">
                  {typeConf.icon} {initiative.custom_type || typeConf.label}
                </span>
                {initiative.is_urgent && (
                  <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase flex items-center gap-1 animate-pulse">
                    <Flame className="w-3 h-3 fill-current" /> Urgent
                  </span>
                )}
              </div>

              <div className="absolute bottom-3 left-4 right-4 text-white space-y-1">
                <span className="font-mono text-[10px] text-amber-300/90 font-bold tracking-wider">
                  {initiative.code}
                </span>
                <h1 className="font-serif font-bold text-lg sm:text-xl leading-snug">
                  {initiative.title}
                </h1>
                <p className="text-[11px] text-stone-200 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-devotional-saffron shrink-0" />
                  {initiative.city}, {initiative.state}
                </p>
              </div>
            </div>

            {initiative.show_donate_summary !== false && (
            <div className="p-4 sm:p-5 space-y-4">
              {/* Live Progress */}
              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block">
                      Raised so far
                    </span>
                    <span className="text-2xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                      ₹{initiative.current_raised.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-stone-500 uppercase font-bold block">
                      Goal
                    </span>
                    <span className="text-sm font-bold text-stone-700 dark:text-stone-300">
                      ₹{initiative.target_amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-400">{pct}% Funded</span>
                  <span className="text-stone-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {initiative.donor_count} Supporters
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2 text-xs text-stone-600 dark:text-stone-400">
                <p className="leading-relaxed">
                  {initiative.objective || initiative.description}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-bold">
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/60">
                    Stage: {initiative.current_stage}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60">
                    80G Eligible Project Escrow
                  </span>
                </div>
              </div>
            </div>
            )}
          </div>
        </aside>

        {/* RIGHT: Unique Initiative Contribution Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl border border-devotional-gold/40 shadow-xl p-4 sm:p-7 space-y-6"
        >
          <div className="border-b border-stone-200 dark:border-stone-800 pb-4 space-y-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-devotional-saffron">
                <Sparkles className="w-3.5 h-3.5" /> Sacred Initiative Contribution
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                Support This Dharma Cause
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                100% of your contribution goes directly to <strong>{initiative.title}</strong> ({initiative.code}).
              </p>
            </div>

            {/* 3-Step Guided Progress Stepper */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[
                { num: 1 as const, label: 'Amount' },
                { num: 2 as const, label: 'Details' },
                { num: 3 as const, label: 'Payment' },
              ].map((s) => {
                const isCurrent = step === s.num;
                const isDone = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    disabled={s.num > step}
                    onClick={() => {
                      if (s.num < step) setStep(s.num);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all ${
                      isCurrent
                        ? 'bg-devotional-maroon text-amber-300 border-devotional-gold shadow-sm'
                        : isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-400/50 cursor-pointer hover:brightness-95'
                        : 'bg-stone-100 dark:bg-stone-800/60 text-stone-400 border-stone-200 dark:border-stone-700 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        isCurrent
                          ? 'bg-amber-400 text-stone-950'
                          : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-300 dark:bg-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {isDone ? '✓' : s.num}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 1: Contribution Amount Tiers */}
          {step === 1 && (
          <div className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
              Step 1 · Choose Your Contribution Amount (₹)
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {tiers.map((tier) => {
                const active = amount === tier && !customAmount;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleAmountPreset(tier)}
                    className={`py-3.5 px-3 rounded-2xl border text-center font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-devotional-maroon to-red-900 text-amber-300 border-devotional-gold shadow-md ring-2 ring-amber-400/50'
                        : 'bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                    }`}
                  >
                    <span className="text-sm sm:text-base font-serif">
                      ₹{tier.toLocaleString('en-IN')}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-bold text-sm">
                ₹
              </span>
              <input
                type="number"
                min={minAllowedAmount}
                value={customAmount}
                onChange={handleCustomAmount}
                placeholder={`Or enter custom amount (Min ₹${minAllowedAmount.toLocaleString('en-IN')})`}
                className={`w-full pl-8 pr-4 py-3 rounded-2xl border bg-stone-50 dark:bg-stone-800 text-sm font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 ${
                  isBelowMin
                    ? 'border-red-500 focus:ring-red-400'
                    : 'border-stone-300 dark:border-stone-700 focus:ring-amber-400'
                }`}
              />
            </div>
            {isBelowMin && (
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                Minimum contribution is ₹{MIN_INITIATIVE_DONATION}. Amounts below ₹{MIN_INITIATIVE_DONATION} cannot be accepted.
              </p>
            )}

            {/* One-tap Complete Goal helper when remaining needed is within reach */}
            {remainingNeeded > 0 && remainingNeeded >= MIN_INITIATIVE_DONATION && amount !== remainingNeeded && (
              <button
                type="button"
                onClick={() => {
                  setAmount(remainingNeeded);
                  setCustomAmount(String(remainingNeeded));
                }}
                className="w-full py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold flex items-center justify-between hover:brightness-95 transition-all cursor-pointer"
              >
                <span>Complete this initiative&apos;s remaining goal</span>
                <span className="font-mono">₹{remainingNeeded.toLocaleString('en-IN')}</span>
              </button>
            )}

            {/* Live Waterfall Surplus Allocation Preview */}
            {hasSurplusRedirect && !isBelowMin && (
              <div className="rounded-2xl border border-amber-400/60 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 space-y-2 text-xs">
                <p className="font-bold text-devotional-maroon dark:text-amber-300 text-[11px] uppercase tracking-wider">
                  Surplus Allocation Preview (Goal Exceeded)
                </p>
                <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                  This initiative needs only <strong>₹{remainingNeeded.toLocaleString('en-IN')}</strong> to complete. Your contribution will automatically cascade as follows:
                </p>
                <div className="space-y-1.5 pt-1">
                  {allocationPlan.map((stepItem, i) => (
                    <div
                      key={`${stepItem.targetType}-${stepItem.initiativeCode || i}`}
                      className="flex items-start justify-between gap-2 bg-white/80 dark:bg-stone-900/70 rounded-xl px-3 py-2 border border-amber-300/40"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {stepItem.initiativeTitle}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400">
                          {stepItem.reason}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                        ₹{stepItem.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleNextFromAmount}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-600 text-white font-serif font-bold text-sm sm:text-base shadow-lg hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
            >
              Continue with ₹{amount.toLocaleString('en-IN')} →
            </button>
          </div>
          )}

          {/* STEP 2: Supporter Details & Location */}
          {step === 2 && (
          <div className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
              Step 2 · Supporter Details &amp; Location
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={donorPhone}
                  onChange={(e) => setDonorPhone(e.target.value)}
                  placeholder="+91 9XXXXXXXXX"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  PAN (Optional for 80G)
                </label>
                <input
                  type="text"
                  value={donorPan}
                  onChange={(e) => setDonorPan(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-mono uppercase"
                />
              </div>

              {/* Country / State / City for Super Admin Geography Analytics */}
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-devotional-saffron" /> Country *
                </label>
                <select
                  value={donorCountry}
                  onChange={(e) => {
                    const nextCountry = e.target.value;
                    setDonorCountry(nextCountry);
                    if (nextCountry !== 'India') {
                      setDonorState('');
                    } else if (!donorState) {
                      setDonorState('Andhra Pradesh');
                    }
                  }}
                  aria-label="Country"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                >
                  {MAIN_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {donorCountry === 'India' ? (
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    State *
                  </label>
                  <select
                    value={donorState}
                    onChange={(e) => setDonorState(e.target.value)}
                    aria-label="State"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  >
                    {INDIA_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    State / Province / Region
                  </label>
                  <input
                    type="text"
                    value={donorState}
                    onChange={(e) => setDonorState(e.target.value)}
                    placeholder="e.g. Texas, Ontario, London"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  City / Town *
                </label>
                <input
                  type="text"
                  required
                  value={donorCity}
                  onChange={(e) => setDonorCity(e.target.value)}
                  placeholder="e.g. Hyderabad, Guntur, Dallas"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>

              <GotraSelect
                label="Gotram (Optional)"
                value={donorGotram}
                onChange={setDonorGotram}
                placeholder="Select Gotram"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Sankethanamam (Optional)
                </label>
                <input
                  type="text"
                  value={donorSankethanamam}
                  onChange={(e) => setDonorSankethanamam(e.target.value.toUpperCase())}
                  placeholder="e.g. AKRAMULAKULA"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 uppercase font-mono text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Dedication / Prayer Note (Optional)
                </label>
                <input
                  type="text"
                  value={dedicationMsg}
                  onChange={(e) => setDedicationMsg(e.target.value)}
                  placeholder="e.g. In memory of elders / Family blessings"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded border-stone-300 text-devotional-maroon focus:ring-devotional-maroon"
              />
              <span>Hide my name publicly on supporter lists (still visible to Super Admin for audit)</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 rounded-2xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-bold text-xs sm:text-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleNextFromDetails}
                className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-600 text-white font-serif font-bold text-sm sm:text-base shadow-lg hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
              >
                Continue to Payment →
              </button>
            </div>
          </div>
          )}

          {/* STEP 3: Review & Proceed to Payment */}
          {step === 3 && (
          <div className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
              Step 3 · Review &amp; Proceed to Payment
            </label>

            <div className="rounded-2xl border border-amber-300/60 bg-amber-50/50 dark:bg-stone-800/70 p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center border-b border-stone-200/80 dark:border-stone-700 pb-2">
                <span className="text-stone-500 dark:text-stone-400">Contribution Amount</span>
                <span className="font-serif font-bold text-xl text-devotional-maroon dark:text-amber-300">
                  ₹{amount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500 dark:text-stone-400 shrink-0">Initiative</span>
                <span className="font-bold text-stone-900 dark:text-stone-100 text-right">
                  {initiative.title} ({initiative.code})
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500 dark:text-stone-400 shrink-0">Supporter</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 text-right">
                  {donorName} {isAnonymous ? '(Anonymous)' : ''}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500 dark:text-stone-400 shrink-0">Contact</span>
                <span className="font-mono text-stone-800 dark:text-stone-200 text-right break-all">
                  {donorPhone} • {donorEmail}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-500 dark:text-stone-400 shrink-0">Location</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 text-right">
                  {[donorCity, donorState, donorCountry].filter(Boolean).join(', ')}
                </span>
              </div>
              {donorGotram && (
                <div className="flex justify-between gap-3">
                  <span className="text-stone-500 dark:text-stone-400 shrink-0">Gotram</span>
                  <span className="font-semibold text-amber-800 dark:text-amber-300 text-right">
                    {donorGotram}
                  </span>
                </div>
              )}
            </div>

            {hasSurplusRedirect && (
              <div className="rounded-2xl border border-emerald-400/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2 text-xs">
                <p className="font-bold text-emerald-800 dark:text-emerald-300 text-[11px] uppercase tracking-wider">
                  Automatic Allocation Breakdown
                </p>
                {allocationPlan.map((stepItem, i) => (
                  <div
                    key={`rev-${stepItem.targetType}-${stepItem.initiativeCode || i}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-stone-700 dark:text-stone-200 truncate">
                      {stepItem.initiativeTitle}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      ₹{stepItem.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!gatewayEnabled && (
              <div className="rounded-2xl border border-amber-400/60 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Online payment gateway is currently disabled</strong> while account activation is in progress. Receipts and certificates are issued strictly after verified{' '}
                  <span className="font-mono font-bold">SUCCESS</span> /{' '}
                  <span className="font-mono font-bold">PAID</span> /{' '}
                  <span className="font-mono font-bold">VERIFIED</span> status.
                </span>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-3.5 rounded-2xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-bold text-xs sm:text-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="submit"
                className={`flex-1 py-3.5 rounded-2xl text-white font-serif font-bold text-sm sm:text-base shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  gatewayEnabled
                    ? 'bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-600 hover:brightness-110 active:scale-[0.99]'
                    : 'bg-stone-600 dark:bg-stone-700 hover:bg-stone-700'
                }`}
              >
                {gatewayEnabled ? (
                  <>
                    <Heart className="w-4 h-4 fill-current text-amber-300" />
                    <span>Pay ₹{amount.toLocaleString('en-IN')}</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 text-amber-300" />
                    <span>Payments Paused (₹{amount.toLocaleString('en-IN')})</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-center text-[11px] text-stone-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Transparent project escrow • Receipts issued strictly on verified payment</span>
            </p>
          </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function InitiativeDonatePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs">Loading initiative contribution page...</div>}>
      <InitiativeDonateContent />
    </Suspense>
  );
}
