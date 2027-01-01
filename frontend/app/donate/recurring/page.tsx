'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Heart, Repeat, ShieldCheck, CheckCircle2, Calendar, ArrowRight, Coins, Clock, MapPin } from 'lucide-react';
import { MOCK_TEMPLES } from '@/lib/mock-data';
import { useLanguage } from '@/lib/language-context';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import { autopayService, paymentGatewayService } from '@/lib/supabase-service';
import { useAuth } from '@/lib/auth-context';

export default function RecurringSevaPage() {
  const { t } = useLanguage();
  const { confirmAction, showAlert } = useConfirmAlert();
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState(102);
  const [customAmount, setCustomAmount] = useState('');
  const [interval, setInterval] = useState<'MONTHLY' | 'QUARTERLY' | 'YEARLY'>('MONTHLY');
  const [category, setCategory] = useState('Nitya Annadanam Seva');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [gatewayEnabled, setGatewayEnabled] = useState(false);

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

  const autopayPresets = [102, 516, 1116, 2116, 5116, 10116];

  const handleSelectPlan = (amt: number) => {
    setSelectedPlan(amt);
    setCustomAmount('');
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes('-')) return;
    setCustomAmount(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setSelectedPlan(parsed);
    } else if (val === '' || parsed <= 0) {
      setSelectedPlan(1);
    }
  };

  const intervalLabel = interval === 'YEARLY' ? 'year' : interval === 'QUARTERLY' ? 'quarter' : 'month';

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gatewayEnabled) {
      showAlert({
        type: 'info',
        title: 'Online AutoPay Launching Soon',
        message:
          'Online recurring offerings are currently unavailable while payment gateway activation is pending. You can explore temples, initiatives, and announcements in the meantime.',
      });
      return;
    }
    if (selectedPlan <= 0 || isNaN(selectedPlan)) {
      showAlert({
        type: 'warning',
        title: 'Valid Amount Required',
        message: 'Autopay recurring donation amount must be a positive number (minimum ₹1).',
      });
      return;
    }

    const intervalTitle = interval === 'YEARLY' ? 'Yearly' : interval === 'QUARTERLY' ? 'Quarterly' : 'Monthly';
    const confirmed = await confirmAction({
      title: `Confirm ${intervalTitle} AutoPay Mandate?`,
      message: `You are scheduling an automatic recurring pledge of ₹${selectedPlan.toLocaleString('en-IN')} per ${intervalLabel} towards "${category}". You can pause, modify, or cancel this pledge at any time from your Devotee Dashboard.`,
      confirmText: `Confirm ₹${selectedPlan}/${intervalLabel}`,
      variant: 'change',
    });

    if (!confirmed) return;

    try {
      await autopayService.createSubscription({
        userId: user?.id,
        categoryName: category,
        amount: selectedPlan,
        interval: interval,
        paymentMethod: 'UPI Autopay',
      });

      setIsSubscribed(true);
      showAlert({
        type: 'change',
        title: 'AutoPay Mandate Registered',
        message: `${intervalTitle} offering of ₹${selectedPlan.toLocaleString('en-IN')} for ${category} successfully scheduled in Supabase.`,
      });
    } catch (err) {
      console.error('[Supabase AutoPay Error]:', err);
      showAlert({
        type: 'error',
        title: 'AutoPay Registration Failed',
        message: 'Could not register mandate with the temple server. Please try again.',
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8 font-sans">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold text-xs uppercase border border-amber-300">
          <Repeat className="w-3.5 h-3.5 text-devotional-saffron" /> {t('autopayBadge')}
        </div>
        <h1 className="text-3xl font-serif font-bold text-devotional-maroon dark:text-amber-400 mt-1">
          {t('autopayTitle')}
        </h1>
        <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">
          {t('autopaySubtitle')}
        </p>
      </div>

      {isSubscribed ? (
        <div className="bg-emerald-50 dark:bg-stone-900 p-8 rounded-3xl border-2 border-emerald-500 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-3xl shadow-lg">
            ✓
          </div>
          <h2 className="text-2xl font-serif font-bold text-emerald-900 dark:text-emerald-300">
            {t('autopaySuccessMsg')}
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-300">
            Your {intervalLabel} contribution of <strong>₹{selectedPlan.toLocaleString('en-IN')}/{intervalLabel}</strong> to Sri Vasavi Matha Penugonda has been authorized. Official 80G receipts will be sent to your WhatsApp and Email automatically every {intervalLabel}.
          </p>
          <div className="pt-2 flex justify-center gap-3 text-xs">
            <Link
              href="/devotee/recurring"
              className="px-6 py-2.5 rounded-xl bg-devotional-maroon text-white font-bold hover:brightness-110 active-press transition-colors shadow-sm"
            >
              Manage
            </Link>
            <Link
              href="/"
              className="px-6 py-2.5 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 font-bold hover:bg-stone-300 active-press transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubscribe} className="bg-white dark:bg-stone-900 p-6 sm:p-8 rounded-3xl border-2 border-devotional-gold/60 shadow-xl space-y-6">
          {/* Frequency / Interval Choice */}
          <div className="space-y-1.5">
            <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-xs block">
              Contribution Frequency
            </label>
            <div className="grid grid-cols-3 gap-2 bg-stone-100 dark:bg-stone-800 p-1.5 rounded-xl border border-stone-200 dark:border-stone-700">
              {(['MONTHLY', 'QUARTERLY', 'YEARLY'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setInterval(opt)}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all text-center ${
                    interval === opt
                      ? 'bg-amber-400 text-stone-950 shadow-sm'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  {opt === 'MONTHLY' ? 'Monthly' : opt === 'QUARTERLY' ? 'Quarterly' : 'Yearly'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-xs block">
              Choose {interval === 'YEARLY' ? 'Yearly' : interval === 'QUARTERLY' ? 'Quarterly' : 'Monthly'} Contribution Tier (₹/{intervalLabel})
            </label>

            {/* Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {autopayPresets.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleSelectPlan(amt)}
                  className={`py-3 rounded-2xl font-bold text-sm transition-all border transform active-press ${
                    selectedPlan === amt && !customAmount
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 border-amber-300 shadow-gold scale-105 font-bold ring-2 ring-amber-300'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}<span className="text-[10px] block opacity-70">/{interval === 'YEARLY' ? 'yr' : interval === 'QUARTERLY' ? 'qtr' : 'mo'}</span>
                </button>
              ))}
            </div>

            {/* Custom Amount */}
            <input
              type="number"
              min="1"
              value={customAmount}
              onChange={handleCustomChange}
              onFocus={(e) => e.target.select()}
              placeholder={t('customAmountPlaceholder')}
              className="w-full px-4 py-3 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {!gatewayEnabled && (
            <div className="rounded-2xl border border-amber-400/60 bg-amber-50/90 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="font-bold">Online Recurring Seva (AutoPay) Is Launching Soon</p>
                <p className="leading-relaxed">
                  Online payment processing is currently disabled, so no mandate will be created or charged. Offerings can currently be made directly at the temple Devasthanam.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/temples"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-devotional-maroon text-amber-100 font-bold text-[11px] hover:brightness-110 transition-all"
                  >
                    <MapPin className="w-3 h-3" /> Explore Temples
                  </Link>
                  <Link
                    href="/initiatives"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-amber-400/70 text-amber-900 dark:text-amber-200 font-bold text-[11px] hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-all"
                  >
                    View Initiatives
                  </Link>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!gatewayEnabled}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-600 text-white font-serif font-bold text-base shadow-xl hover:shadow-2xl hover:brightness-110 active-press transition-all flex items-center justify-center gap-2 border border-devotional-gold/60 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {gatewayEnabled ? (
              <>
                <Heart className="w-5 h-5 fill-current text-amber-300" />
                <span>Activate</span>
                <span className="font-mono text-sm font-sans">₹{selectedPlan.toLocaleString('en-IN')}/{interval === 'YEARLY' ? 'yr' : interval === 'QUARTERLY' ? 'qtr' : 'mo'}</span>
              </>
            ) : (
              <>
                <Clock className="w-5 h-5 text-amber-200" />
                <span>Online AutoPay Coming Soon</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
