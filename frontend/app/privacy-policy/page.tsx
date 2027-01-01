import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, Trash2, Mail, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Sri Vasavi Seva',
  description:
    'Privacy Policy for Sri Vasavi Kanyaka Parameswari Matha digital devotional platform and mobile app.',
};

export default function PrivacyPolicyPage() {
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

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-300/60">
          <ShieldCheck className="w-3.5 h-3.5" /> Privacy &amp; Data Protection
        </div>

        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-devotional-maroon dark:text-amber-400">
          Privacy Policy
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Last updated: {lastUpdated} • Sri Vasavi Kanyaka Parameswari Matha (Sri Vasavi Seva)
        </p>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm p-6 sm:p-8 space-y-6 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            1. Introduction
          </h2>
          <p>
            Sri Vasavi Seva (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the
            Sri Vasavi Kanyaka Parameswari Matha website and mobile application. This Privacy Policy
            explains what information we collect, how we use it, and how you can control or delete
            your data.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            2. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Account &amp; Profile Details:</strong> When you sign in with Google or create
              an account, we may collect your name, email address, mobile number, and optional
              devotional details such as Gotram, Sankethanamam, city, state, and country.
            </li>
            <li>
              <strong>Preferences &amp; App Activity:</strong> Language preference (English/Telugu),
              notification read status, and selected temple preferences stored locally on your
              device or in our secure database.
            </li>
            <li>
              <strong>Offerings &amp; Payment Data:</strong> Online payment processing is currently
              disabled. We do <strong>not</strong> collect or store credit card, debit card, CVV, or
              banking credentials in the app. When online payments are enabled in the future through
              a certified payment gateway, payment processing will be handled directly by that
              gateway and governed by its security standards.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            3. How We Use Your Information
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To authenticate your account and personalize your devotee dashboard.</li>
            <li>To display temple directories, schedules, initiatives, and official updates.</li>
            <li>To maintain platform security, prevent abuse, and respond to support requests.</li>
            <li>To improve performance and reliability across web and mobile devices.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300 flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" /> 4. Data Storage &amp; Security
          </h2>
          <p>
            Your account data is transmitted over encrypted HTTPS/TLS connections and stored securely
            using Supabase infrastructure with authentication and access controls. We never sell,
            rent, or trade your personal information to third-party advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            5. Third-Party Services
          </h2>
          <p>
            Our app uses trusted service providers solely to operate core functionality:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Google Sign-In:</strong> Used for optional authentication and email
              verification.
            </li>
            <li>
              <strong>Supabase:</strong> Used for secure database storage and authentication.
            </li>
            <li>
              <strong>Vercel / Cloud Hosting:</strong> Used to deliver the web and app interface
              securely over HTTPS.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300 flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-red-500" /> 6. Data Retention &amp; Account Deletion
          </h2>
          <p>
            You may request deletion of your account and associated profile data at any time. Visit
            our{' '}
            <Link
              href="/delete-account"
              className="font-bold text-devotional-maroon dark:text-amber-400 underline"
            >
              Account Deletion page
            </Link>{' '}
            for step-by-step instructions. Note that legally required audit or financial records
            (where applicable) may be retained as required by law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300">
            7. Children&rsquo;s Privacy
          </h2>
          <p>
            Our platform is intended for general devotional audiences and does not knowingly collect
            personal information from children under 13 without parental consent.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-amber-300 flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-500" /> 8. Contact Us
          </h2>
          <p>
            For privacy questions or data requests, contact us at:{' '}
            <a
              href="mailto:rakesh9652289106@gmail.com"
              className="font-semibold text-devotional-maroon dark:text-amber-400 underline"
            >
              rakesh9652289106@gmail.com
            </a>
          </p>
        </section>

        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-4 text-xs">
          <Link href="/terms" className="text-devotional-maroon dark:text-amber-400 font-bold hover:underline">
            Terms &amp; Conditions
          </Link>
          <Link href="/delete-account" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            Delete Account
          </Link>
        </div>
      </div>
    </div>
  );
}
