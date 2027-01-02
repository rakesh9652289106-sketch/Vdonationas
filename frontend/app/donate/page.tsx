'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MOCK_TEMPLES, MOCK_CATEGORIES, MOCK_CAMPAIGNS } from '@/lib/mock-data';
import { PaymentProviderEngine } from '@/lib/payment-provider';
import ReceiptViewModal from '@/components/ReceiptViewModal';
import {
  Heart,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Lock,
  QrCode,
  CreditCard,
  Building,
  RefreshCw,
  Sparkles,
  Users,
  Share2,
  Printer,
} from 'lucide-react';
import { DevotionalSelect } from '@/components/ui/DevotionalSelect';
import { NakshatraSelect, GotraSelect } from '@/components/ui/VedicSelects';
import { recordInitiativeDonation } from '@/lib/initiatives-data';
import { useConfirmAlert } from '@/lib/confirm-alert-context';
import { donationsService, templeService, paymentGatewayService } from '@/lib/supabase-service';
import { Temple } from '@/lib/types';
import { useAuth } from '@/lib/auth-context';
import { DEVOTIONAL_SEVAS, findDevotionalSeva, DevotionalSeva } from '@/lib/seva-data';
import {
  getTempleSevaVisibility,
  getCustomApprovedCategoriesForTemple,
} from '@/lib/temple-governance-store';

function DonationFormContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { confirmAction, showAlert } = useConfirmAlert();
  const { user } = useAuth();

  const initialTempleId = searchParams.get('templeId') || MOCK_TEMPLES[0].id;
  const initialCategoryId = searchParams.get('categoryId') || '';
  const initialCampaignId = searchParams.get('campaignId') || '';
  const initialInitiativeId = searchParams.get('initiativeId') || '';
  const initialInitiativeTitle = searchParams.get('title') || '';
  const initialSevaParam = searchParams.get('seva') || searchParams.get('purpose') || initialCategoryId;

  const matchedInitialSeva = findDevotionalSeva(initialSevaParam || initialInitiativeTitle);

  // Form State
  const [temples, setTemples] = useState<Temple[]>(MOCK_TEMPLES);
  const [selectedTempleId, setSelectedTempleId] = useState(initialTempleId);

  React.useEffect(() => {
    let isMounted = true;
    templeService
      .getAllTemples()
      .then((all) => {
        if (isMounted && all && all.length > 0) {
          setTemples(all);
          if (!initialTempleId || !all.some((t) => t.id === initialTempleId)) {
            setSelectedTempleId(all[0].id);
          }
        }
      })
      .catch((err) => {
        console.warn('[Donate] Failed to load live temples:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [initialTempleId]);
  const [selectedSeva, setSelectedSeva] = useState<DevotionalSeva | undefined>(matchedInitialSeva);
  const [showSevaSelector, setShowSevaSelector] = useState(false);
  const [availableSevas, setAvailableSevas] = useState<DevotionalSeva[]>(DEVOTIONAL_SEVAS);

  React.useEffect(() => {
    const computeSevas = () => {
      const visibilityMap = getTempleSevaVisibility(selectedTempleId);
      const visibleStandard = DEVOTIONAL_SEVAS.filter(
        (seva) => visibilityMap[seva.id] !== false
      );
      const customApproved = getCustomApprovedCategoriesForTemple(selectedTempleId).map(
        (cat): DevotionalSeva => ({
          id: cat.id,
          name: cat.name,
          teluguName: cat.name,
          subtitle: 'Temple-Special Seva',
          teluguSubtitle: 'ప్రత్యేక ఆలయ సేవ',
          desc: cat.description,
          icon: cat.icon || '🪔',
          amount: 1001,
          presets: [501, 1001, 2501, 5001, 10001],
          mantra: 'Sacred Temple-Specific Offering',
          deity: 'Sri Vasavi Kanyaka Parameswari Ammavaru',
          tag: 'SPECIAL SEVA',
          taxInfo: 'Exempt under Section 80G(5)(vi) of IT Act 1961',
        })
      );
      const merged = [...visibleStandard, ...customApproved];
      setAvailableSevas(merged);

      if (merged.length > 0 && selectedSeva && !merged.some((s) => s.id === selectedSeva.id)) {
        setSelectedSeva(merged[0]);
        setPurpose(merged[0].name);
        setAmount(merged[0].amount);
      }
    };

    computeSevas();
    window.addEventListener('temple_seva_visibility_updated', computeSevas);
    window.addEventListener('categories_updated', computeSevas);
    return () => {
      window.removeEventListener('temple_seva_visibility_updated', computeSevas);
      window.removeEventListener('categories_updated', computeSevas);
    };
  }, [selectedTempleId]);

  const [purpose, setPurpose] = useState<string>(
    matchedInitialSeva
      ? matchedInitialSeva.name
      : initialInitiativeTitle
      ? `Initiative: ${initialInitiativeTitle}`
      : initialInitiativeId
      ? `Initiative: ${initialInitiativeId}`
      : 'Annadanam Seva'
  );
  const initialAmountParam = searchParams.get('amount');
  const [amount, setAmount] = useState<number>(
    initialAmountParam
      ? parseInt(initialAmountParam, 10) || (matchedInitialSeva ? matchedInitialSeva.amount : 1001)
      : matchedInitialSeva
      ? matchedInitialSeva.amount
      : 1001
  );
  const [customAmount, setCustomAmount] = useState('');

  const sanitizeMobile = (val?: string | null) => {
    if (!val) return '';
    const trimmed = val.trim();
    return trimmed.toUpperCase() === 'N/A' ? '' : trimmed;
  };

  const [donorName, setDonorName] = useState<string>(() => (typeof window !== 'undefined' ? localStorage.getItem('vdonations_devotee_name') || '' : ''));
  const [donorEmail, setDonorEmail] = useState<string>(() => (typeof window !== 'undefined' ? localStorage.getItem('vdonations_devotee_email') || '' : ''));
  const [donorPhone, setDonorPhone] = useState<string>(() => (typeof window !== 'undefined' ? sanitizeMobile(localStorage.getItem('vdonations_devotee_mobile')) : ''));
  const [donorPan, setDonorPan] = useState('');
  const [donorGotra, setDonorGotra] = useState<string>(() => (typeof window !== 'undefined' ? localStorage.getItem('vdonations_selected_gotram') || '' : ''));
  const [donorSankethanamam, setDonorSankethanamam] = useState<string>(() => (typeof window !== 'undefined' ? localStorage.getItem('vdonations_selected_sankethanamam') || '' : ''));
  const [donorNakshatra, setDonorNakshatra] = useState('');
  const [onBehalfOf, setOnBehalfOf] = useState('');
  const [dedicationMsg, setDedicationMsg] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'QR' | 'CARD' | 'NETBANKING'>('UPI');
  const [gatewayEnabled, setGatewayEnabled] = useState(false);

  React.useEffect(() => {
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

  // Auto-fill and reactively update devotee details
  React.useEffect(() => {
    if (user) {
      if (user.fullName) setDonorName(user.fullName);
      if (user.email) setDonorEmail(user.email);
      const cleanedUserMobile = sanitizeMobile(user.mobile);
      setDonorPhone(cleanedUserMobile);
      if (user.gotram) setDonorGotra(user.gotram);
      if (user.sankethanamam) setDonorSankethanamam(user.sankethanamam);
    } else if (typeof window !== 'undefined') {
      const storedName = localStorage.getItem('vdonations_devotee_name');
      const storedEmail = localStorage.getItem('vdonations_devotee_email');
      const storedPhone = sanitizeMobile(localStorage.getItem('vdonations_devotee_mobile'));
      const storedGotra = localStorage.getItem('vdonations_selected_gotram');
      const storedSankethanamam = localStorage.getItem('vdonations_selected_sankethanamam');

      if (storedName) setDonorName(storedName);
      if (storedEmail) setDonorEmail(storedEmail);
      setDonorPhone(storedPhone);
      if (storedGotra) setDonorGotra(storedGotra);
      if (storedSankethanamam) setDonorSankethanamam(storedSankethanamam);
    }

    const handleProfileUpdate = (e: any) => {
      const updated = e.detail;
      if (updated) {
        if (updated.fullName) setDonorName(updated.fullName);
        if (updated.email) setDonorEmail(updated.email);
        if (updated.mobile !== undefined) setDonorPhone(sanitizeMobile(updated.mobile));
        if (updated.gotram) setDonorGotra(updated.gotram);
        if (updated.sankethanamam !== undefined) setDonorSankethanamam(updated.sankethanamam);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('vdonations_profile_updated', handleProfileUpdate);
      return () => window.removeEventListener('vdonations_profile_updated', handleProfileUpdate);
    }
  }, [user]);

  // Checkout Steps
  const [step, setStep] = useState<'DETAILS' | 'PAYMENT' | 'VERIFYING' | 'SUCCESS'>('DETAILS');
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);

  const currentTemple = temples.find((t) => t.id === selectedTempleId) || temples[0] || MOCK_TEMPLES[0];
  const presets = selectedSeva?.presets || [102, 516, 1116, 2116, 5116, 10116];

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      const shareText = `Blessed to offer seva of ₹${receiptData?.amount || amount} to ${currentTemple.name}. Pranamam 🙏`;
      if (navigator.share) {
        navigator.share({
          title: 'Sri Vasavi Matha Seva',
          text: shareText,
          url: window.location.origin,
        }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText);
        showAlert({
          type: 'info',
          title: 'Copied to Clipboard',
          message: 'Seva details and temple receipt link copied to clipboard.',
        });
      }
    }
  };

  const handleAmountPreset = (val: number) => {
    setAmount(val);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val.includes('-')) return;
    setCustomAmount(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      setAmount(num);
    } else if (val === '' || num <= 0) {
      setAmount(102);
    }
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || isNaN(amount)) {
      showAlert({
        type: 'warning',
        title: 'Valid Amount Required',
        message: 'Donation amount must be a positive number (minimum ₹102).',
      });
      return;
    }
    setStep('PAYMENT');
  };

  const handleConfirmPayment = async () => {
    if (!gatewayEnabled) {
      showAlert({
        type: 'info',
        title: 'Online Payments Paused',
        message:
          'Online payment gateway is currently disabled while account activation is in progress. No payment has been processed and no receipt has been issued.',
      });
      return;
    }

    setStep('VERIFYING');
    setIsProcessing(true);

    try {
      // 1. Record real verified donation into Supabase (activates triggers for receipts, stats, and notifications)
      const { donation, transactionId, receipt: dbReceipt } = await donationsService.createDonation({
        amount,
        paymentMethod,
        donorName: isAnonymous ? 'Anonymous Devotee' : donorName,
        donorEmail,
        donorPhone,
        donorPan,
        donorGotram: donorGotra,
        donorSankethanamam: donorSankethanamam || user?.sankethanamam || undefined,
        dedicationMsg: dedicationMsg,
        onBehalfOf,
        isAnonymous,
        initiativeId: initialInitiativeId || undefined,
        userId: user?.id,
      });

      if (initialInitiativeId) {
        recordInitiativeDonation(initialInitiativeId, amount);
      }

      const receiptNo = dbReceipt?.receipt_no || `RCP-${new Date().getFullYear()}-${donation?.id ? donation.id.slice(0, 6).toUpperCase() : '1082'}`;
      const verificationCode = dbReceipt?.verification_code || `VRF-${transactionId.slice(-6).toUpperCase()}`;

      const receipt = {
        receiptNo: receiptNo,
        donationId: donation?.donation_id || `DON-${Date.now()}`,
        templeName: currentTemple.name,
        trustName: currentTemple.trustName,
        donorName: isAnonymous ? 'Anonymous Devotee' : donorName,
        amount,
        categoryName: selectedSeva ? selectedSeva.name : purpose,
        campaignTitle: initialInitiativeId
          ? `Initiative (${initialInitiativeId})`
          : initialCampaignId
          ? 'Campaign Support'
          : undefined,
        date: new Date().toLocaleString(),
        paymentMethod,
        transactionId: transactionId,
        taxInfo: currentTemple.taxBenefitInfo,
        verificationCode: verificationCode,
      };

      setReceiptData(receipt);
      setStep('SUCCESS');
    } catch (err) {
      console.error('[Supabase Donation Error]:', err);
      showAlert({
        type: 'error',
        title: 'Donation Processing Error',
        message: 'Could not record donation with the temple server. Please try again.',
      });
      setStep('DETAILS');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-10">
      {/* Header Stepper */}
      <div className="text-center space-y-2 mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-devotional-saffron text-xs font-bold uppercase">
          <ShieldCheck className="w-4 h-4" /> SECURE DIGITAL SEVA GATEWAY
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
          Make a Sacred Donation
        </h1>
        <p className="text-stone-600 dark:text-stone-300 text-xs">
          Your offering is 100% server-verified and generates an official 80G digital receipt immediately.
        </p>
      </div>

      {/* STEP CONTENT CONTAINER */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-xl overflow-hidden">
        {step === 'DETAILS' && (
          <form onSubmit={handleProceedToPayment} className="p-4 sm:p-10 space-y-6 sm:space-y-8">
            {/* Sacred Dedicated Seva Highlight Showcase */}
            {selectedSeva && (
              <div className="relative p-5 sm:p-7 rounded-3xl bg-gradient-to-br from-stone-900 via-amber-950/70 to-stone-950 border-2 border-amber-400/80 shadow-[0_12px_40px_rgba(212,175,55,0.25)] text-stone-100 overflow-hidden">
                <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-8 w-44 h-44 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-devotional-maroon via-devotional-saffron to-amber-400 text-amber-100 flex items-center justify-center text-3xl sm:text-4xl shadow-gold border-2 border-amber-300 shrink-0">
                      {selectedSeva.icon}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-500/50 flex items-center gap-1 shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Selected Sacred Seva
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-amber-400" /> Section 80G Certified
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-800 text-stone-300 font-semibold">
                          {selectedSeva.tag}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-amber-300 flex flex-wrap items-baseline gap-2">
                        <span>{selectedSeva.name}</span>
                        <span className="text-xs sm:text-sm text-amber-200/80 font-normal">({selectedSeva.teluguName})</span>
                      </h2>
                      <p className="text-[11px] sm:text-xs font-bold text-devotional-saffron uppercase tracking-wider">
                        {selectedSeva.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-400/20 gap-2 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-stone-400 uppercase tracking-wider block">Recommended Offering</span>
                      <span className="text-xl sm:text-2xl font-serif font-bold text-amber-300">
                        ₹{selectedSeva.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSevaSelector(!showSevaSelector)}
                      className="text-[11px] px-3.5 py-1.5 rounded-xl border border-amber-400/50 bg-stone-900/90 hover:bg-amber-400/20 text-amber-300 font-semibold transition-all hover:border-amber-300 active-press"
                    >
                      {showSevaSelector ? '✕ Close Other Sevas' : '⇄ Change Seva'}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-stone-300 mt-3.5 pt-3 border-t border-amber-400/20 leading-relaxed relative z-10">
                  {selectedSeva.desc}
                </p>
                <div className="mt-2 text-[11px] text-amber-300/80 font-serif italic relative z-10">
                  🙏 {selectedSeva.mantra}
                </div>
              </div>
            )}

            {/* Sacred Initiative Highlight Banner */}
            {initialInitiativeId && (
              <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-400/10 border-2 border-devotional-gold/60 flex items-start sm:items-center justify-between gap-3 shadow-md">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-devotional-maroon dark:text-amber-300 bg-devotional-gold/20 px-2 py-0.5 rounded border border-devotional-gold/50">
                      {initialInitiativeId}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-emerald-600 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" /> Section 80G Verified Initiative
                    </span>
                  </div>
                  <h3 className="font-serif font-bold text-sm sm:text-base text-stone-900 dark:text-stone-100">
                    {initialInitiativeTitle || 'Sacred Vasavi Matha Initiative'}
                  </h3>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Your contribution is designated exclusively to this project escrow and logged transparently.
                  </p>
                </div>
              </div>
            )}

            {/* Step 1: Temple Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                1. Select Temple Shrine
              </label>
              <DevotionalSelect
                value={selectedTempleId}
                onChange={setSelectedTempleId}
                placeholder="Select Temple Devasthanam"
                searchPlaceholder="Search holy shrines by name, city or state..."
                footerText={`${temples.length} Sacred Devasthanam${temples.length === 1 ? '' : 's'} Available`}
                options={temples.map((t) => ({
                  value: t.id,
                  label: t.name,
                  sublabel: `${t.city || ''}${t.city && t.state ? ', ' : ''}${t.state || ''}`,
                  badge: (t.name || 'T').charAt(0).toUpperCase(),
                }))}
              />
            </div>

            {/* Step 2: Seva Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  2. Devotional Seva / Offering Cause
                </label>
                {selectedSeva && !showSevaSelector && (
                  <button
                    type="button"
                    onClick={() => setShowSevaSelector(true)}
                    className="text-xs text-amber-700 dark:text-amber-400 hover:underline font-semibold flex items-center gap-1"
                  >
                    <span>⇄ Browse all {availableSevas.length} sevas</span>
                  </button>
                )}
              </div>

              {/* If a specific seva is chosen and user hasn't clicked "Change Seva":
                  ONLY SHOW THAT SPECIFIC SEVA SELECTED WITH A NEAT UI! */}
              {selectedSeva && !showSevaSelector ? (
                <div className="p-4 sm:p-5 rounded-2xl border-2 border-devotional-maroon bg-gradient-to-r from-amber-50 to-orange-50/50 dark:from-stone-950 dark:to-stone-900 dark:border-amber-400/70 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3.5">
                    <span className="text-3xl">{selectedSeva.icon}</span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-sm sm:text-base text-stone-900 dark:text-amber-300">
                          {selectedSeva.name}
                        </h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Selected
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-600 dark:text-stone-300">
                        {selectedSeva.subtitle} • <span className="italic">{selectedSeva.teluguName}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSevaSelector(true)}
                    className="text-xs px-3.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 font-semibold shrink-0"
                  >
                    Change
                  </button>
                </div>
              ) : (
                /* Full grid of all 7 Authentic Sevas with clean UI */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {availableSevas.map((seva) => {
                    const isSelected = (selectedSeva?.id === seva.id) || (purpose === seva.name);
                    return (
                      <button
                        type="button"
                        key={seva.id}
                        onClick={() => {
                          setSelectedSeva(seva);
                          setPurpose(seva.name);
                          setAmount(seva.amount);
                          setCustomAmount('');
                          setShowSevaSelector(false);
                        }}
                        className={`p-3.5 rounded-2xl text-left border transition-all relative overflow-hidden group ${
                          isSelected
                            ? 'border-devotional-maroon bg-amber-50 dark:bg-stone-950 text-devotional-maroon dark:text-amber-300 shadow-md dark:border-amber-400 ring-2 ring-amber-400/40'
                            : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:border-amber-400 hover:shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-2xl">{seva.icon}</span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-amber-300 font-serif">
                            ₹{seva.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="mt-2 space-y-0.5">
                          <h4 className="font-serif font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 group-hover:text-amber-400 transition-colors">
                            {seva.name}
                          </h4>
                          <p className="text-[10px] font-bold text-devotional-saffron uppercase tracking-wider">
                            {seva.subtitle}
                          </p>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 line-clamp-2 pt-0.5">
                            {seva.desc}
                          </p>
                        </div>
                        {isSelected && (
                          <div className="mt-2 pt-1 border-t border-amber-300/40 dark:border-amber-400/20 flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" /> Selected Seva
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Choose Amount */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                3. Choose Offering Amount (INR ₹)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {presets.map((val) => (
                  <button
                    type="button"
                    key={val}
                    onClick={() => handleAmountPreset(val)}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      amount === val && !customAmount
                        ? 'bg-devotional-maroon text-white border-devotional-maroon shadow-md'
                        : 'bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    ₹{val.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
              <div>
                <input
                  type="number"
                  min="102"
                  placeholder="Or enter custom amount in ₹ (minimum 102)"
                  value={customAmount}
                  onChange={handleCustomAmountChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-xs text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-devotional-maroon"
                />
              </div>
            </div>

            {/* Step 4: Donor Information */}
            <div className="space-y-4 pt-4 border-t border-stone-200 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  4. Devotee & Tax Information
                </label>
                {(donorGotra || donorEmail || donorSankethanamam) && (
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-700 flex items-center gap-1">
                    ✨ Auto-filled from Profile
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Email Address (for Digital Receipt) *
                  </label>
                  <input
                    type="email"
                    required
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    PAN Card Number (Optional for 80G Tax Exemption)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ABCDE1234F"
                    value={donorPan}
                    onChange={(e) => setDonorPan(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 uppercase font-mono"
                  />
                </div>
              </div>

              {/* Devotional Sankalpam Details (Gotram, Sankethanamam & Nakshatram) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
                <GotraSelect
                  label="Devotee Gotram (for Temple Sankalpam)"
                  value={donorGotra}
                  onChange={setDonorGotra}
                  placeholder="Select Gotram"
                />
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Sankethanamam
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AKRAMULAKULA"
                    value={donorSankethanamam}
                    onChange={(e) => setDonorSankethanamam(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 uppercase font-mono"
                  />
                </div>
                <NakshatraSelect
                  label="Devotee Janma Nakshatra"
                  value={donorNakshatra}
                  onChange={setDonorNakshatra}
                  placeholder="Select Nakshatra (Optional)"
                />
              </div>

              {/* Family Dedication */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Donate on behalf of family / person
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. On behalf of my parents"
                    value={onBehalfOf}
                    onChange={(e) => setOnBehalfOf(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Personal Dedication Message / Prayer
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Birthday blessing / Memorial prayer"
                    value={dedicationMsg}
                    onChange={(e) => setDedicationMsg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900"
                  />
                </div>
              </div>

              {/* Anonymous Checkbox */}
              <div className="flex items-center gap-2 text-xs pt-2">
                <input
                  type="checkbox"
                  id="anon"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded border-stone-300 text-devotional-maroon focus:ring-devotional-maroon"
                />
                <label htmlFor="anon" className="text-stone-700 dark:text-stone-300 font-medium">
                  Donate anonymously (Hide my name on public campaign supporter walls)
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-sm hover:brightness-110 shadow-gold active-press transition-all flex items-center justify-center gap-2"
            >
              <span>Pay</span>
              <span className="font-mono">₹{amount.toLocaleString('en-IN')}</span>
            </button>
          </form>
        )}

        {/* STEP 2: PAYMENT METHOD SELECTION */}
        {step === 'PAYMENT' && (
          <div className="p-6 sm:p-10 space-y-6">
            <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
              <h2 className="font-serif font-bold text-xl text-devotional-maroon dark:text-amber-400">
                Select Payment Method
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Paying ₹{amount.toLocaleString('en-IN')} to {currentTemple.name} ({purpose})
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('UPI')}
                className={`p-4 rounded-2xl border flex items-center gap-3 text-left transition-all active-press ${
                  paymentMethod === 'UPI'
                    ? 'border-devotional-maroon bg-amber-50 dark:bg-stone-800 shadow-md ring-2 ring-devotional-maroon/20'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-devotional-maroon text-amber-300 flex items-center justify-center font-bold text-xs">
                  UPI
                </div>
                <div>
                  <p className="font-bold text-xs text-stone-900 dark:text-stone-100">UPI Instant Pay</p>
                  <p className="text-[10px] text-stone-500">GPay, PhonePe, Paytm, BHIM</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('QR')}
                className={`p-4 rounded-2xl border flex items-center gap-3 text-left transition-all active-press ${
                  paymentMethod === 'QR'
                    ? 'border-devotional-maroon bg-amber-50 dark:bg-stone-800 shadow-md ring-2 ring-devotional-maroon/20'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-devotional-maroon text-amber-300 flex items-center justify-center font-bold text-xs">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-xs text-stone-900 dark:text-stone-100">Scan Dynamic QR</p>
                  <p className="text-[10px] text-stone-500">Scan & pay from any mobile app</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CARD')}
                className={`p-4 rounded-2xl border flex items-center gap-3 text-left transition-all active-press ${
                  paymentMethod === 'CARD'
                    ? 'border-devotional-maroon bg-amber-50 dark:bg-stone-800 shadow-md ring-2 ring-devotional-maroon/20'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-devotional-maroon text-amber-300 flex items-center justify-center font-bold text-xs">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-xs text-stone-900 dark:text-stone-100">Cards</p>
                  <p className="text-[10px] text-stone-500">Visa, MasterCard, RuPay</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('NETBANKING')}
                className={`p-4 rounded-2xl border flex items-center gap-3 text-left transition-all active-press ${
                  paymentMethod === 'NETBANKING'
                    ? 'border-devotional-maroon bg-amber-50 dark:bg-stone-800 shadow-md ring-2 ring-devotional-maroon/20'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-devotional-maroon text-amber-300 flex items-center justify-center font-bold text-xs">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-xs text-stone-900 dark:text-stone-100">Net Banking</p>
                  <p className="text-[10px] text-stone-500">All major Indian banks</p>
                </div>
              </button>
            </div>

            {!gatewayEnabled && (
              <div className="rounded-2xl border border-amber-400/60 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Online offerings are launching soon.</strong> No online payment will be charged through the app right now. Devotees may currently offer sevas directly at the temple Devasthanam.
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => setStep('DETAILS')}
                className="px-6 py-3 rounded-2xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 font-bold text-xs active-press"
              >
                Back
              </button>
              <button
                type="button"
                disabled={isProcessing || !gatewayEnabled}
                onClick={handleConfirmPayment}
                className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-sm hover:brightness-110 active-press transition-all shadow-gold disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isProcessing ? 'Processing...' : gatewayEnabled ? 'Pay' : 'Online Offerings Coming Soon'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SERVER-SIDE VERIFICATION IN PROGRESS */}
        {step === 'VERIFYING' && (
          <div className="p-12 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-devotional-maroon flex items-center justify-center mx-auto animate-spin">
              <RefreshCw className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                Offering your seva...
              </h2>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Connecting securely to payment gateway...
              </p>
            </div>
          </div>
        )}

        {/* STEP 4: DONATION SUCCESS (Spiritual + Functional) */}
        {step === 'SUCCESS' && receiptData && (
          <div className="p-6 sm:p-10 text-center space-y-6 bg-gradient-to-b from-amber-50/40 via-white to-amber-50/20 dark:from-stone-900 dark:to-stone-950">
            <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-950/80 text-devotional-saffron flex items-center justify-center mx-auto border-4 border-devotional-gold/40 shadow-xl">
              <Sparkles className="w-10 h-10 text-amber-500 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                TRANSACTION CONFIRMED
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
                Dhanyavadaha! Your seva has been received.
              </h2>
              <p className="text-stone-600 dark:text-stone-300 text-xs max-w-md mx-auto">
                May Sri Vasavi Kanyaka Parameswari Matha bless you and your family with peace, health, and prosperity.
              </p>
            </div>

            <div className="max-w-md mx-auto p-5 bg-white dark:bg-stone-900 rounded-2xl border border-devotional-gold/30 text-xs text-left space-y-2.5 shadow-sm">
              <div className="flex justify-between border-b border-stone-100 dark:border-stone-800 pb-2">
                <span className="text-stone-500">Devotee:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">{receiptData.donorName}</span>
              </div>
              <div className="flex justify-between border-b border-stone-100 dark:border-stone-800 pb-2">
                <span className="text-stone-500">Matha:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100 text-right">{receiptData.templeName}</span>
              </div>
              <div className="flex justify-between border-b border-stone-100 dark:border-stone-800 pb-2">
                <span className="text-stone-500">Offering:</span>
                <span className="font-bold text-base text-devotional-maroon dark:text-amber-400">₹{receiptData.amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Receipt:</span>
                <span className="font-mono font-bold text-stone-800 dark:text-stone-200">{receiptData.receiptNo}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReceiptData(receiptData)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-xs shadow-gold hover:brightness-110 active-press transition-all flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Receipt
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="px-6 py-3 rounded-xl border border-devotional-maroon text-devotional-maroon dark:text-amber-400 font-bold text-xs hover:bg-amber-50 dark:hover:bg-stone-800 active-press transition-all flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="px-6 py-3 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold text-xs hover:bg-stone-200 active-press transition-all"
              >
                Home
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Receipt Modal Trigger */}
      {receiptData && (
        <ReceiptViewModal receiptData={receiptData} onClose={() => setReceiptData(null)} />
      )}
    </div>
  );
}

export default function SmartDonationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs">Loading donation gateway...</div>}>
      <DonationFormContent />
    </Suspense>
  );
}
