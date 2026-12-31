'use client';

import React, { useEffect, useState } from 'react';
import { MOCK_TEMPLES } from '@/lib/mock-data';
import { templeService, paymentGatewayService } from '@/lib/supabase-service';
import { Temple } from '@/lib/types';
import { MedalTier } from '@/lib/medals';
import { Heart, Sparkles, ShieldCheck, Flame, Clock } from 'lucide-react';
import VasaviDonationSuccessModal from './VasaviDonationSuccessModal';
import MedalUnlockCelebrationModal from './MedalUnlockCelebrationModal';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import { DevotionalSelect } from '@/components/ui/DevotionalSelect';
import { useRouter } from 'next/navigation';

export default function VasaviDonationCard3D() {
  const { showAlert } = useConfirmAlert();
  const router = useRouter();
  const [temples, setTemples] = useState<Temple[]>(MOCK_TEMPLES);
  const [selectedTempleId, setSelectedTempleId] = useState(MOCK_TEMPLES[0].id);
  const [gatewayEnabled, setGatewayEnabled] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    paymentGatewayService
      .isEnabled()
      .then((enabled) => {
        if (isMounted) setGatewayEnabled(enabled);
      })
      .catch(() => {
        if (isMounted) setGatewayEnabled(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    templeService
      .getAllTemples()
      .then((all) => {
        if (isMounted && all && all.length > 0) {
          const isVasaviMatha = (t: Temple) =>
            t.code === 'TPL-VASAVI-001' ||
            (t.name || '').toLowerCase().includes('matha') ||
            (t.city || '').toLowerCase().includes('penugonda');

          const sorted = [...all].sort((a, b) => {
            const aDef = isVasaviMatha(a) ? 0 : 1;
            const bDef = isVasaviMatha(b) ? 0 : 1;
            return aDef - bDef;
          });

          const defaultTemple = sorted[0];
          setTemples(sorted);
          setSelectedTempleId((prev) =>
            prev === MOCK_TEMPLES[0].id || !sorted.some((t) => t.id === prev)
              ? defaultTemple.id
              : prev
          );
        }
      })
      .catch((err) => {
        console.warn('[Swarna Hundi] Failed to load live temples:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);
  const [selectedCategory, setSelectedCategory] = useState('Annadanam Seva');
  const [amount, setAmount] = useState(102);
  const [customAmount, setCustomAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [lastDonation, setLastDonation] = useState<any>(null);
  const [unlockedMedalAlert, setUnlockedMedalAlert] = useState<MedalTier | null>(null);

  const presetAmounts = [102, 516, 1116, 2116, 5116, 10116];

  const sevaCategories = [
    { name: 'Annadanam Seva', desc: 'Offer food to devotees' },
    { name: 'Pushpa Seva', desc: 'Offer flowers to the Goddess' },
    { name: 'Matha Development', desc: 'Support temple development' },
    { name: 'Pooja Seva', desc: 'Participate in sacred worship' },
    { name: 'Community Development', desc: 'Support Arya Vysya community initiatives' },
    { name: 'Education', desc: 'Support educational initiatives' },
    { name: 'Social Service', desc: 'Support community welfare' },
  ];

  const handleAmountSelect = (val: number) => {
    setAmount(val);
    setCustomAmount('');
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes('-')) return;
    setCustomAmount(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setAmount(parsed);
    } else if (val === '' || parsed <= 0) {
      setAmount(102);
    }
  };

  const VERIFIED_STATUSES = ['SUCCESS', 'PAID', 'VERIFIED'];

  const handleDonateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || isNaN(amount)) {
      showAlert({
        type: 'warning',
        title: 'Valid Amount Required',
        message: 'Donation amount must be a positive number (minimum ₹1).',
      });
      return;
    }

    // Never simulate a successful payment or issue a receipt/certificate
    // while payment_gateway_config.enabled is false.
    if (!gatewayEnabled) {
      showAlert({
        type: 'info',
        title: 'Online Payments Coming Soon',
        message:
          'Online payment gateway is currently disabled while account activation is in progress. No payment has been processed and no receipt or certificate has been issued.',
      });
      return;
    }

    const params = new URLSearchParams({
      templeId: selectedTempleId,
      seva: selectedCategory,
      amount: String(amount),
    });
    router.push(`/donate?${params.toString()}`);
  };

  return (
    <div className="relative max-w-6xl mx-auto">
      {/* 3D Elevated Glass Panel Container */}
      <div className="bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl rounded-3xl border-2 border-devotional-gold/60 shadow-[0_25px_70px_-15px_rgba(107,29,47,0.4)] p-6 sm:p-8 space-y-5 transition-all duration-300">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-amber-300/40 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-devotional-saffron text-[11px] font-bold uppercase tracking-wider">
              <Flame className="w-4 h-4 text-devotional-saffron animate-pulse" /> SRI VASAVI MATHA DIVINE SEVA
            </span>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
              Swarna Hundi & Instant 80G Seva
            </h3>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-devotional-maroon dark:text-amber-300 flex items-center justify-center font-bold text-xl shadow-gold shrink-0">
            🌺
          </div>
        </div>

        {/* Single-Screen Balanced 2-Column Form Layout */}
        <form onSubmit={handleDonateSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch text-xs sm:text-sm">
          {/* LEFT COLUMN: Temple Location & 7 Seva Categories */}
          <div className="lg:col-span-6 space-y-4 flex flex-col">
            {/* Temple Shrine Selector */}
            <div className="space-y-1.5">
              <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-[11px]">
                Select Matha / Temple Location
              </label>
              <DevotionalSelect
                value={selectedTempleId}
                onChange={setSelectedTempleId}
                placeholder="Select Temple Devasthanam"
                searchPlaceholder="Search shrines by name or city..."
                footerText={`${temples.length} Sacred Devasthanam${temples.length === 1 ? '' : 's'} Available`}
                options={temples.map((t) => ({
                  value: t.id,
                  label: t.name,
                  sublabel: `${t.city || ''}${t.city && t.state ? ', ' : ''}${t.state || ''}`,
                  badge: (t.name || 'V').charAt(0).toUpperCase(),
                }))}
              />
            </div>

            {/* 7 Seva Categories Selector */}
            <div className="space-y-2 flex-1 flex flex-col">
              <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-[11px]">
                Select Seva Category
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                {sevaCategories.map((cat, idx) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-4 py-3 rounded-xl text-left transition-all border cursor-pointer ${
                      idx === sevaCategories.length - 1 ? 'sm:col-span-2' : ''
                    } ${
                      selectedCategory === cat.name
                        ? 'bg-gradient-to-r from-devotional-maroon to-devotional-maroon-dark text-amber-300 border-devotional-gold shadow-md font-bold'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                    }`}
                  >
                    <p className="font-serif font-bold text-sm leading-tight">{cat.name}</p>
                    <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{cat.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Amount Display, Presets, Payment Mode & Submit CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            {/* Contribution Amount Display */}
            <div className="space-y-3">
              <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-[11px] block">
                Select Contribution Amount (₹)
              </label>
              <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-900 py-5 px-5 rounded-2xl border-2 border-amber-400/80 text-center space-y-1 shadow-gold">
                <span className="text-[11px] text-stone-600 dark:text-stone-400 uppercase font-bold tracking-wider">
                  Selected Seva Offering
                </span>
                <div className="text-4xl sm:text-5xl font-serif font-bold text-devotional-maroon dark:text-amber-300 transition-all duration-300 drop-shadow-sm">
                  ₹{amount.toLocaleString('en-IN')}
                </div>
              </div>

              {/* Preset Amount Buttons */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {presetAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleAmountSelect(amt)}
                    className={`py-2.5 rounded-xl font-bold text-xs transition-all border cursor-pointer ${
                      amount === amt && !customAmount
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 border-amber-300 shadow-gold ring-2 ring-amber-300/70'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-amber-400'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              {/* Custom Amount Input */}
              <input
                type="number"
                value={customAmount}
                onChange={handleCustomChange}
                placeholder="Or enter custom amount in ₹"
                className="w-full px-4 py-3 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-sm font-semibold text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider text-[11px]">
                Payment Gateway Mode
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {['UPI', 'CARD', 'NETBANKING'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center border transition-all cursor-pointer ${
                      paymentMethod === method
                        ? 'bg-emerald-700 text-white border-emerald-500 shadow-md'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-emerald-400/60'
                    }`}
                  >
                    {method === 'UPI' ? '📱 UPI / QR' : method === 'CARD' ? '💳 Card' : '🏦 NetBanking'}
                  </button>
                ))}
              </div>
            </div>

            {/* CTA Button + Security / Gateway Status Notice */}
            <div className="space-y-2.5">
              {!gatewayEnabled && (
                <div className="rounded-xl border border-amber-400/60 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2.5 text-[11px] sm:text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Online payments coming soon.</strong> Receipts and certificates are issued strictly after verified payment confirmation (<span className="font-mono">SUCCESS</span> / <span className="font-mono">PAID</span> / <span className="font-mono">VERIFIED</span>).
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className={`w-full py-4 rounded-2xl text-white font-serif font-bold text-base sm:text-lg shadow-xl transition-all flex items-center justify-center gap-2 border cursor-pointer ${
                  gatewayEnabled
                    ? 'bg-gradient-to-r from-devotional-maroon via-devotional-saffron to-amber-600 hover:shadow-2xl hover:brightness-110 active:scale-[0.99] border-devotional-gold/60'
                    : 'bg-stone-600 dark:bg-stone-700 hover:bg-stone-700 border-stone-500/60'
                }`}
              >
                {isProcessing ? (
                  <span className="flex items-center gap-2 animate-pulse">
                    <Sparkles className="w-5 h-5 text-amber-300" /> Processing Sacred Offering...
                  </span>
                ) : gatewayEnabled ? (
                  <>
                    <Heart className="w-5 h-5 fill-current text-amber-300" /> Offer Seva of ₹
                    {amount.toLocaleString('en-IN')}
                  </>
                ) : (
                  <>
                    <Clock className="w-5 h-5 text-amber-300" /> Payments Paused (₹
                    {amount.toLocaleString('en-IN')} Selected)
                  </>
                )}
              </button>

              <div className="text-center text-[11px] text-stone-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>256-Bit Encrypted • Receipts issued only on verified payment</span>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* 3D Success Modal — strictly gated on verified Supabase status */}
      {showSuccessModal &&
        lastDonation &&
        VERIFIED_STATUSES.includes(String(lastDonation.status || '').toUpperCase()) && (
          <VasaviDonationSuccessModal
            donationData={lastDonation}
            onClose={() => setShowSuccessModal(false)}
          />
        )}

      {/* Medal Unlock Alert Modal */}
      {unlockedMedalAlert && (
        <MedalUnlockCelebrationModal
          unlockedTier={unlockedMedalAlert}
          onClose={() => setUnlockedMedalAlert(null)}
        />
      )}
    </div>
  );
}
