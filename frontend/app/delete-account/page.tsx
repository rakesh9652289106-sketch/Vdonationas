'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2, ArrowLeft, CheckCircle2, Mail, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { useConfirmAlert } from '@/lib/confirm-alert-context';

export default function DeleteAccountPage() {
  const { user, logout } = useAuth();
  const { confirmAction, showAlert } = useConfirmAlert();
  const [emailInput, setEmailInput] = useState(user?.email || '');
  const [isDeleting, setIsDeleting] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const handleDeleteProfileData = async () => {
    if (!user?.id) return;

    const confirmed = await confirmAction({
      title: 'Delete Account & Profile Data?',
      message:
        'This will permanently clear your devotee profile details (name, Gotram, Sankethanamam, location, and mobile) from Sri Vasavi Seva and sign you out. You can also email us to purge authentication records completely.',
      confirmText: 'Yes, Delete My Data',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setIsDeleting(true);
      await supabase
        .from('profiles')
        .update({
          full_name: 'Deleted User',
          mobile: null,
          gotram: null,
          sankethanamam: null,
          country: null,
          state: null,
          sankalpam_completed: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      setRequestSubmitted(true);
      await logout();
      showAlert({
        type: 'success',
        title: 'Account Deletion Initiated',
        message:
          'Your profile details have been cleared and you have been signed out. Our team will complete full authentication removal if requested via email.',
      });
    } catch (err: any) {
      showAlert({
        type: 'error',
        title: 'Deletion Failed',
        message: err?.message || 'Unable to process your request right now. Please email support.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const mailtoSubject = encodeURIComponent('Account Deletion Request - Sri Vasavi Seva');
  const mailtoBody = encodeURIComponent(
    `Hello Sri Vasavi Seva Team,\n\nPlease permanently delete my account and all associated personal data.\n\nRegistered Email: ${emailInput || user?.email || '[enter your email]'}\nMobile (if any): ${user?.mobile || '[optional]'}\n\nThank you.`
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8 font-sans">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-devotional-maroon dark:text-amber-400 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-xs font-bold border border-red-300/60">
          <Trash2 className="w-3.5 h-3.5" /> Data Control
        </div>

        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
          Delete Your Account
        </h1>
        <p className="text-xs text-stone-600 dark:text-stone-400">
          Sri Vasavi Kanyaka Parameswari Matha (Sri Vasavi Seva) — Web &amp; Mobile App
        </p>
      </div>

      {requestSubmitted ? (
        <div className="bg-emerald-50 dark:bg-stone-900 border-2 border-emerald-500 rounded-3xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-serif font-bold text-emerald-900 dark:text-emerald-300">
            Deletion Request Processed
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
            Your devotee profile details have been cleared and you have been signed out. To ensure
            complete removal of your Google Sign-In authentication record from our servers, please
            send a confirmation email if needed.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 rounded-full bg-devotional-maroon text-white text-xs font-bold hover:brightness-110 transition-all"
          >
            Return Home
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm p-6 sm:p-8 space-y-6 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">What data is deleted vs. retained</p>
              <p>
                <strong>Deleted:</strong> Name, email association, mobile number, Gotram,
                Sankethanamam, location preferences, and local app session data.
              </p>
              <p>
                <strong>Retained (if legally required):</strong> Any verified financial/tax audit
                records required by law are retained strictly for compliance.
              </p>
            </div>
          </div>

          {user && !user.isGuest && (
            <div className="p-5 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 space-y-3">
              <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
                Option 1: Clear Your Signed-In Profile Immediately
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Currently signed in as <strong>{user.email || user.fullName}</strong>.
              </p>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteProfileData}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'Clearing Profile...' : 'Delete My Profile & Sign Out'}</span>
              </button>
            </div>
          )}

          <div className="p-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 space-y-3">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-stone-100">
              {user && !user.isGuest ? 'Option 2: Request Full Account Removal via Email' : 'Request Account Deletion via Email'}
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Enter your registered email below and click the button to send a deletion request. We
              process all requests within 7 business days.
            </p>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Enter your registered email address"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <a
              href={`mailto:rakesh9652289106@gmail.com?subject=${mailtoSubject}&body=${mailtoBody}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-devotional-maroon text-amber-100 font-bold text-xs hover:brightness-110 transition-all"
            >
              <Mail className="w-4 h-4" />
              <span>Send Account Deletion Email</span>
            </a>
          </div>

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-4 text-xs">
            <Link href="/privacy-policy" className="text-devotional-maroon dark:text-amber-400 font-bold hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-devotional-maroon dark:text-amber-400 font-bold hover:underline">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
