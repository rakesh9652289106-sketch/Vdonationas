import React from 'react';
import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Terms & Conditions | Sri Vasavi Seva',
  description:
    'Terms and Conditions for using the Sri Vasavi Kanyaka Parameswari Matha web platform and mobile application.',
};

export default function TermsPage() {
  const lastUpdated = 'January 1, 2027';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 font-sans">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-devotional-maroon dark:text-amber-400 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-xs font-bold border border-amber-300/60">
          <FileText className="w-3.5 h-3.5" /> Platform Terms
        </div>

        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
          Terms &amp; Conditions
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Last updated: {lastUpdated} • Sri Vasavi Kanyaka Parameswari Matha (Sri Vasavi Seva)
        </p>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm p-6 sm:p-8 space-y-6 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using the Sri Vasavi Seva website or mobile app, you agree to be bound
            by these Terms &amp; Conditions and our{' '}
            <Link
              href="/privacy-policy"
              className="font-bold text-devotional-maroon dark:text-amber-400 underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            2. Platform Features &amp; Online Offerings
          </h2>
          <p>
            The platform provides temple directories, maps, devotional updates, Gotram and
            Sankethanamam lookup tools, and initiative information. Online payment processing is
            currently disabled while payment gateway activation is pending. No online charges are
            made through the app right now. When online offerings are enabled in the future,
            official receipts and eligible Section 80G tax certificates (where applicable) will be
            issued strictly after server-side payment verification.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            3. User Accounts &amp; Responsibilities
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>You are responsible for maintaining the confidentiality of your account.</li>
            <li>You agree to provide accurate profile information when registering.</li>
            <li>
              You may not misuse the app, attempt unauthorized access, or disrupt platform services.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            4. Content &amp; Availability
          </h2>
          <p>
            Temple timings, announcements, and initiative details are updated by authorized
            administrators and provided in good faith. We reserve the right to update, pause, or
            modify features at any time to improve the platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            5. Limitation of Liability
          </h2>
          <p>
            To the maximum extent permitted by applicable law, Sri Vasavi Seva is not liable for
            indirect, incidental, or consequential damages resulting from use or inability to use
            the platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            6. Contact &amp; Support
          </h2>
          <p>
            For questions about these Terms, please email{' '}
            <a
              href="mailto:rakesh9652289106@gmail.com"
              className="font-semibold text-devotional-maroon dark:text-amber-400 underline"
            >
              rakesh9652289106@gmail.com
            </a>
            .
          </p>
        </section>

        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-4 text-xs">
          <Link href="/privacy-policy" className="text-devotional-maroon dark:text-amber-400 font-bold hover:underline">
            Privacy Policy
          </Link>
          <Link href="/delete-account" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            Delete Account
          </Link>
        </div>
      </div>
    </div>
  );
}
