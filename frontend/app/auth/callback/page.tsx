'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Sparkles, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { templeAudio } from '@/lib/templeAudio';
import { findGotramBySankethanamam } from '@/lib/gothiram-data';
import { isSuperAdminUser, isTempleAdminUser, isFinanceAdminUser, getEffectiveUserRole } from '@/lib/rbac';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [statusMessage, setStatusMessage] = useState('Verifying sacred credentials with Sri Vasavi Matha Sanctuary...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let handled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let unsubscribe: (() => void) | null = null;

    const processAuth = async () => {
      try {
        try {
          templeAudio.playFlowerChime(0.5);
        } catch (e) {}

        // 0. Surface OAuth error params immediately instead of hanging until timeout
        if (typeof window !== 'undefined') {
          const searchParams = new URLSearchParams(window.location.search);
          const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
          const oauthError =
            searchParams.get('error_description') ||
            hashParams.get('error_description') ||
            searchParams.get('error') ||
            hashParams.get('error');

          if (oauthError) {
            if (isMounted) setErrorMessage(decodeURIComponent(oauthError.replace(/\+/g, ' ')));
            return;
          }

          // If PKCE code is present, exchange it explicitly before falling back to getSession
          const code = searchParams.get('code');
          if (code) {
            const { data: exchangeData, error: exchangeError } =
              await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) {
              console.error('[OAuth Callback] Code exchange error:', exchangeError);
              if (isMounted) setErrorMessage(exchangeError.message);
              return;
            }
            if (exchangeData?.session?.user) {
              handled = true;
              await handleDevoteeSession(exchangeData.session.user, exchangeData.session.access_token);
              return;
            }
          }
        }

        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error('[OAuth Callback] Session error:', sessionError);
          if (isMounted) setErrorMessage(sessionError.message);
          return;
        }

        if (session?.user) {
          handled = true;
          await handleDevoteeSession(session.user, session.access_token);
          return;
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
          if (currentSession?.user && !handled) {
            handled = true;
            if (timeoutId) clearTimeout(timeoutId);
            authListener.subscription.unsubscribe();
            await handleDevoteeSession(currentSession.user, currentSession.access_token);
          }
        });
        unsubscribe = () => authListener.subscription.unsubscribe();

        timeoutId = setTimeout(() => {
          if (isMounted && !handled) {
            setErrorMessage('Authentication session timed out. Please try signing in again.');
          }
        }, 8000);

      } catch (err: any) {
        console.error('[OAuth Callback] Unexpected error:', err);
        if (isMounted) setErrorMessage(err?.message || 'Authentication failed.');
      }
    };

    const handleDevoteeSession = async (user: any, token: string) => {
      if (!isMounted) return;

      setStatusMessage('Harmonizing devotee profile and sacred Gotram...');

      try {
        // 1. Query profile by Supabase user id or email
        let { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (!profile && user.email) {
          const { data: profileByEmail } = await supabase
            .from('profiles')
            .select('*')
            .eq('email', user.email)
            .maybeSingle();
          if (profileByEmail) {
            profile = profileByEmail;
          }
        }

        const devoteeEmail = user.email || profile?.email || '';

        // 1b. If user came from New Sankalpam (registration) and this email is ALREADY registered,
        // DO NOT auto-login — sign out and direct them to the Login page!
        let cameFromNewSankalpam = false;
        try {
          const pendingRaw = localStorage.getItem('vdonations_pending_sankalpam');
          if (pendingRaw) {
            const parsedPending = JSON.parse(pendingRaw);
            cameFromNewSankalpam = parsedPending?.authProvider === 'sankalpam_google_pending';
          }
        } catch {}

        const isExistingRegisteredAccount = Boolean(
          profile &&
            (profile.sankalpam_completed === true ||
              (profile.gotram && profile.gotram !== 'General Devotee') ||
              (profile.mobile && profile.mobile.trim() !== '') ||
              ['SUPER_ADMIN', 'TEMPLE_ADMIN', 'FINANCE_ADMIN'].includes(
                (profile.role || '').toUpperCase()
              ))
        );

        if (cameFromNewSankalpam && isExistingRegisteredAccount) {
          try {
            localStorage.removeItem('vdonations_pending_sankalpam');
            await supabase.auth.signOut();
          } catch {}
          if (isMounted) {
            setIsVerified(false);
            setErrorMessage(
              `Already registered account: "${devoteeEmail}" is already registered in Sri Vasavi Matha Sanctuary. Please go to the Devotee Sign In page to log in.`
            );
          }
          return;
        }

        const rawDevoteeMobile = profile?.mobile || user.user_metadata?.mobile || '';
        const rawRole = (profile?.role || '').toUpperCase();
        const isSuper = isSuperAdminUser(rawDevoteeMobile, devoteeEmail);
        const devoteeMobile = rawDevoteeMobile || (isSuper ? '+919652289106' : '');
        const effectiveRole = isSuper ? 'SUPER_ADMIN' : getEffectiveUserRole(rawRole, devoteeMobile, devoteeEmail);
        const isSuperAdmin = isSuper;
        const isTempleAdmin = isTempleAdminUser(effectiveRole, devoteeMobile, devoteeEmail);
        const isFinanceAdmin = isFinanceAdminUser(effectiveRole, devoteeMobile, devoteeEmail);

        const devoteeName =
          profile?.full_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          (isSuperAdmin ? 'RAKESH' : 'Sri Vasavi Devotee');
        let devoteeGotram = profile?.gotram;
        let devoteeSankethanamam = profile?.sankethanamam;

        // Auto-fill Gotram and Sankethanamam based on user or community mapping
        if (devoteeEmail.toLowerCase() === 'rakesh9652289106@gmail.com') {
          if (!devoteeSankethanamam) devoteeSankethanamam = 'NAABILLA';
          if (!devoteeGotram || devoteeGotram === 'General Devotee') {
            devoteeGotram = '44 - MOUTHKALYASA';
          }
        } else if (devoteeSankethanamam && (!devoteeGotram || devoteeGotram === 'General Devotee')) {
          const matched = findGotramBySankethanamam(devoteeSankethanamam);
          if (matched) {
            devoteeGotram = `${matched.id} - ${matched.name}`;
          }
        }

        // Sync to Supabase profiles
        if (devoteeGotram || devoteeSankethanamam) {
          const syncData: any = {
            sankalpam_completed: true,
            updated_at: new Date().toISOString(),
          };
          if (devoteeGotram) syncData.gotram = devoteeGotram;
          if (devoteeSankethanamam) syncData.sankethanamam = devoteeSankethanamam;

          try {
            if (user.id) {
              await supabase.from('profiles').update(syncData).eq('id', user.id);
            }
            if (devoteeEmail) {
              await supabase.from('profiles').update(syncData).eq('email', devoteeEmail);
            }
          } catch (syncErr) {
            console.warn('[OAuth Callback] Supabase sync error:', syncErr);
          }
        }

        // 2. Admins NEVER get redirected to gotram selection
        if (isSuperAdmin) {
          const userSession = {
            id: user.id,
            fullName: 'RAKESH',
            email: devoteeEmail,
            mobile: devoteeMobile || '+919652289106',
            gotram: devoteeGotram || '44 - MOUTHKALYASA',
            sankethanamam: devoteeSankethanamam || 'NAABILLA',
            role: 'SUPER_ADMIN',
            authProvider: 'google',
            authenticatedAt: new Date().toISOString(),
          };

          try {
            localStorage.setItem('vdonations_user_session', JSON.stringify(userSession));
            localStorage.setItem('vdonations_auth_token', token);
            localStorage.setItem('vdonations_active_role', 'SUPER_ADMIN');
            localStorage.setItem('vdonations_devotee_name', userSession.fullName);
            localStorage.setItem('vdonations_devotee_mobile', userSession.mobile);
            localStorage.setItem('vdonations_devotee_email', userSession.email);
            localStorage.setItem('vdonations_selected_gotram', userSession.gotram);
            localStorage.setItem('vdonations_selected_sankethanamam', userSession.sankethanamam);
            localStorage.removeItem('vdonations_pending_sankalpam');
            document.cookie = 'vdonations_auth=1; path=/; max-age=86400; SameSite=Lax';
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('vdonations_profile_updated', { detail: userSession }));
            }
          } catch (e) {}

          setIsVerified(true);
          setStatusMessage('Welcome, Super Admin RAKESH! Entering Command Center...');
          setTimeout(() => {
            router.replace('/admin/super/dashboard');
          }, 800);
          return;
        }

        if (isTempleAdmin) {
          const userSession = {
            id: user.id,
            fullName: devoteeName,
            email: devoteeEmail,
            mobile: devoteeMobile,
            gotram: devoteeGotram || '1 - ACHAYANASA',
            sankethanamam: devoteeSankethanamam || '',
            role: 'TEMPLE_ADMIN',
            templeId: profile?.temple_id,
            authProvider: 'google',
            authenticatedAt: new Date().toISOString(),
          };

          try {
            localStorage.setItem('vdonations_user_session', JSON.stringify(userSession));
            localStorage.setItem('vdonations_auth_token', token);
            localStorage.setItem('vdonations_active_role', 'TEMPLE_ADMIN');
            localStorage.setItem('vdonations_devotee_name', userSession.fullName);
            localStorage.setItem('vdonations_devotee_mobile', userSession.mobile);
            localStorage.setItem('vdonations_devotee_email', userSession.email);
            if (userSession.gotram) localStorage.setItem('vdonations_selected_gotram', userSession.gotram);
            if (userSession.sankethanamam) localStorage.setItem('vdonations_selected_sankethanamam', userSession.sankethanamam);
            localStorage.removeItem('vdonations_pending_sankalpam');
            document.cookie = 'vdonations_auth=1; path=/; max-age=86400; SameSite=Lax';
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('vdonations_profile_updated', { detail: userSession }));
            }
          } catch (e) {}

          setIsVerified(true);
          setStatusMessage('Welcome, Temple Admin! Entering Devasthanam Portal...');
          setTimeout(() => {
            router.replace('/admin/temple/dashboard');
          }, 800);
          return;
        }

        if (isFinanceAdmin) {
          const userSession = {
            id: user.id,
            fullName: devoteeName,
            email: devoteeEmail,
            mobile: devoteeMobile,
            gotram: devoteeGotram || '1 - ACHAYANASA',
            sankethanamam: devoteeSankethanamam || '',
            role: 'FINANCE_ADMIN',
            templeId: profile?.temple_id,
            authProvider: 'google',
            authenticatedAt: new Date().toISOString(),
          };

          try {
            localStorage.setItem('vdonations_user_session', JSON.stringify(userSession));
            localStorage.setItem('vdonations_auth_token', token);
            localStorage.setItem('vdonations_active_role', 'FINANCE_ADMIN');
            localStorage.setItem('vdonations_devotee_name', userSession.fullName);
            localStorage.setItem('vdonations_devotee_mobile', userSession.mobile);
            localStorage.setItem('vdonations_devotee_email', userSession.email);
            if (userSession.gotram) localStorage.setItem('vdonations_selected_gotram', userSession.gotram);
            if (userSession.sankethanamam) localStorage.setItem('vdonations_selected_sankethanamam', userSession.sankethanamam);
            localStorage.removeItem('vdonations_pending_sankalpam');
            document.cookie = 'vdonations_auth=1; path=/; max-age=86400; SameSite=Lax';
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('vdonations_profile_updated', { detail: userSession }));
            }
          } catch (e) {}

          setIsVerified(true);
          setStatusMessage('Welcome, Finance Admin! Entering Sanctuary Finance Portal...');
          setTimeout(() => {
            router.replace('/admin/finance/dashboard');
          }, 800);
          return;
        }

        // 3. For Devotees: prompt for Gotram & Sankethanamam ONLY on first login
        const hasCompletedSankalpam =
          profile?.sankalpam_completed === true ||
          Boolean(
            devoteeGotram &&
            devoteeGotram !== 'General Devotee' &&
            devoteeSankethanamam &&
            devoteeSankethanamam.trim()
          );

        if (!hasCompletedSankalpam) {
          // FIRST TIME ONLY: Prompt for Gotram & Sankethanamam
          // Preserve any name/mobile/password entered in New Sankalpam before Google verification
          let existingPending: any = {};
          try {
            const rawPending = localStorage.getItem('vdonations_pending_sankalpam');
            if (rawPending) existingPending = JSON.parse(rawPending);
          } catch {}

          const pendingData = {
            fullName: existingPending.fullName || devoteeName,
            mobileNumber: existingPending.mobileNumber || devoteeMobile || '',
            password: existingPending.password || undefined,
            email: devoteeEmail,
            authProvider: 'google',
            userId: user.id,
          };

          try {
            localStorage.setItem('vdonations_pending_sankalpam', JSON.stringify(pendingData));
            localStorage.setItem('vdonations_auth_token', token);
            localStorage.setItem('vdonations_active_role', 'DEVOTEE');
            document.cookie = 'vdonations_auth=1; path=/; max-age=86400; SameSite=Lax';
          } catch (e) {}

          setIsVerified(true);
          setStatusMessage('Welcome! Proceeding to Sacred Gotram (102 Gotras) & Sankethanamam...');
          setTimeout(() => {
            router.replace('/sankalpam/gotram');
          }, 900);
        } else {
          // SUBSEQUENT LOGINS (Same Email): Details already saved, never ask again!
          const userSession = {
            id: user.id,
            fullName: devoteeName,
            email: devoteeEmail,
            mobile: devoteeMobile,
            gotram: devoteeGotram || '1 - ACHAYANASA',
            sankethanamam: devoteeSankethanamam || '',
            role: 'DEVOTEE',
            authProvider: 'google',
            authenticatedAt: new Date().toISOString(),
          };

          try {
            localStorage.setItem('vdonations_user_session', JSON.stringify(userSession));
            localStorage.setItem('vdonations_auth_token', token);
            localStorage.setItem('vdonations_active_role', 'DEVOTEE');
            localStorage.setItem('vdonations_selected_gotram', userSession.gotram);
            if (userSession.sankethanamam) {
              localStorage.setItem('vdonations_selected_sankethanamam', userSession.sankethanamam);
            }
            localStorage.setItem('vdonations_devotee_name', userSession.fullName);
            if (userSession.email) {
              localStorage.setItem('vdonations_devotee_email', userSession.email);
            }
            if (userSession.mobile) {
              localStorage.setItem('vdonations_devotee_mobile', userSession.mobile);
            }
            localStorage.removeItem('vdonations_pending_sankalpam');
            document.cookie = 'vdonations_auth=1; path=/; max-age=86400; SameSite=Lax';
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('vdonations_profile_updated', { detail: userSession }));
            }
          } catch (e) {}

          setIsVerified(true);
          setStatusMessage('Blessed by Sri Vasavi Matha! Entering your sanctuary...');
          setTimeout(() => {
            router.replace('/');
          }, 800);
        }
      } catch (err: any) {
        console.error('[OAuth Callback Profile Sync Error]:', err);
        router.replace('/');
      }
    };

    processAuth();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      if (unsubscribe) unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen w-full bg-radial from-[#380b13] via-[#1c0509] to-[#080203] flex items-center justify-center p-4 text-white">
      <div className="relative w-full max-w-md p-8 rounded-3xl bg-[#1f0509]/95 border-2 border-[#d4af37]/60 shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_50px_rgba(212,175,55,0.3)] text-center space-y-6">
        
        {/* Ornate Gold Diya Halo */}
        <div
          className={`relative mx-auto w-24 h-24 rounded-full p-1 flex items-center justify-center transition-all duration-500 ${
            errorMessage
              ? 'bg-gradient-to-tr from-amber-500 via-red-500 to-amber-700 shadow-[0_0_35px_rgba(245,158,11,0.45)]'
              : isVerified
              ? 'bg-gradient-to-tr from-emerald-400 via-[#d4af37] to-emerald-600 shadow-[0_0_40px_rgba(52,211,153,0.65)] scale-105'
              : 'bg-gradient-to-tr from-[#ffe494] via-[#d4af37] to-[#804f08] shadow-[0_0_35px_rgba(212,175,55,0.6)]'
          }`}
        >
          <div className="w-full h-full rounded-full bg-[#170305] flex items-center justify-center">
            {errorMessage ? (
              <AlertTriangle className="w-10 h-10 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]" />
            ) : isVerified ? (
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center animate-in zoom-in duration-300">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.75)]" />
              </div>
            ) : (
              <div className="relative flex items-center justify-center w-14 h-14">
                <div className="w-14 h-14 rounded-full border-[3px] border-[#f5d77f]/20 border-t-[#ffe494] border-r-[#d4af37] animate-spin" />
                <Sparkles className="w-5 h-5 text-[#ffe494] absolute animate-pulse drop-shadow-[0_0_8px_rgba(255,228,148,0.8)]" />
              </div>
            )}
          </div>
        </div>

        {/* Title & Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-xs font-serif font-bold text-[#f7d885] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#e5a93b]" />
            <span>Sri Vasavi Matha Sanctuary</span>
          </div>
          
          <h2 className="text-xl font-serif font-bold text-[#ffe89e]">
            {errorMessage
              ? errorMessage.toLowerCase().includes('already registered')
                ? 'Already Registered Account'
                : 'Devotee Verification Notice'
              : isVerified
              ? 'Verification Successful'
              : 'Connecting to Sacred Portal'}
          </h2>
          
          <p className="text-xs text-[#e8cda2] leading-relaxed">
            {errorMessage || statusMessage}
          </p>
        </div>

        {/* Error Recovery CTA */}
        {errorMessage && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#ffe494] via-[#f7d885] to-[#d4af37] text-[#240a0c] font-serif font-bold text-xs hover:brightness-110 transition-all cursor-pointer shadow-gold"
            >
              Return to Devotee Login Portal
            </button>
          </div>
        )}

        {/* Footer Seal */}
        <div className="pt-4 border-t border-[#d4af37]/25 flex items-center justify-center gap-2 text-[10px] text-[#f5d77f]/75">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Penugonda Moola Sthalam • 256-Bit SSL Encrypted</span>
        </div>

      </div>
    </div>
  );
}
