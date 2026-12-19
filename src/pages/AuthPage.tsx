import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Info,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  ArrowLeft,
} from 'lucide-react';
import { RakshakLogo } from '../components/RakshakLogo';
import { signInWithFirebaseGoogle } from '../firebase';
import { apiGetAuthStatus, apiLaunchOtp, apiSendOtp, apiVerifyOtp, setAuthToken } from '../utils/api';
import type { AppRoute, AuthUser } from '../types';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser, token: string) => void;
  onExploreDemo: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function AuthPage({ onAuthenticated, onExploreDemo, onNavigate }: AuthPageProps) {
  const [mode, setMode] = useState<'register' | 'signin'>('register');
  const [step, setStep] = useState<'choose' | 'form' | 'otp'>('choose');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState('');
  const [deliveryToken, setDeliveryToken] = useState<string | null>(null);
  const [launchLinks, setLaunchLinks] = useState<{
    whatsappNativeUrl: string;
    whatsappWebUrl: string;
    smsUrl: string;
  } | null>(null);
  const [linksLoading, setLinksLoading] = useState(false);
  const [launchedChannel, setLaunchedChannel] = useState<'whatsapp' | 'sms' | null>(null);
  const [resendSec, setResendSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMobileDevice =
    typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    void apiGetAuthStatus().catch(() => {});
  }, []);

  useEffect(() => {
    if (resendSec <= 0) return;
    const t = setTimeout(() => setResendSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSec]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleBusy(true);
    try {
      const fbUser = await signInWithFirebaseGoogle();
      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Paytm User';
      const handleBase = displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'user';
      onAuthenticated(
        {
          id: fbUser.uid,
          name: displayName,
          maskedPhone: fbUser.email || 'Google Verified',
          upiHandle: `${handleBase}@ptsbi`,
          role: 'customer',
          createdAt: new Date().toISOString(),
          authProvider: 'firebase-google',
        },
        ''
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-blocked')) {
        setError('Popup blocked by browser. Allow popups for this site or sign in with Mobile OTP below.');
      } else if (msg.includes('popup-closed-by-user')) {
        setError('Google sign-in window was closed before completing. Please try again.');
      } else if (msg.includes('unauthorized-domain')) {
        setError('This preview domain is not yet authorized in Firebase Console Auth settings. Use Mobile OTP below or add this domain in Firebase.');
      } else {
        setError(msg || 'Google Sign-In could not complete. Please try Mobile OTP below.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (mode === 'register' && !consentChecked) {
      setError('Please accept the sandbox consent and privacy notice to continue.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiSendOtp({
        phone: phone.trim(),
        mode,
        name: mode === 'register' ? name.trim() : undefined,
      });
      setMaskedPhone(res.maskedPhone);
      setDeliveryToken(res.deliveryToken || null);
      setLaunchLinks(null);
      setLaunchedChannel(null);
      setOtp('');
      setResendSec(30);
      setStep('otp');

      // Prefetch native deep links immediately so the user's tap is 100% synchronous (no gesture loss, zero clipboard)
      if (res.deliveryToken) {
        setLinksLoading(true);
        try {
          const urls = await apiLaunchOtp({ token: res.deliveryToken });
          setLaunchLinks({
            whatsappNativeUrl: urls.whatsappNativeUrl,
            whatsappWebUrl: urls.whatsappWebUrl,
            smsUrl: urls.smsUrl,
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not prepare WhatsApp / SMS app links.');
        } finally {
          setLinksLoading(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiVerifyOtp({ phone: phone.trim(), otp: otp.trim(), mode });
      setLaunchLinks(null);
      setLaunchedChannel(null);
      setDeliveryToken(null);
      setAuthToken(res.token);
      onAuthenticated({ ...res.user, authProvider: 'mobile-otp-preview' }, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F6F8] dark:bg-[#070A12] flex flex-col">
      <div className="max-w-lg w-full mx-auto px-4 py-4 sm:py-8 flex-1 flex flex-col justify-center">
        <div className="flex items-center justify-between mb-3">
          <RakshakLogo subtitle="Think Before You Pay" />
          <button
            type="button"
            onClick={() => onNavigate('/intro')}
            className="text-xs font-bold text-[#0072CE] dark:text-[#5ED4FF] hover:underline cursor-pointer"
          >
            3D Auto Tour
          </button>
        </div>

        {/* Compact Auth & Device OTP Status */}
        <div className="mb-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 px-3 py-2 flex items-start gap-2 text-[11px] text-sky-900 dark:text-sky-200">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0072CE] dark:text-[#5ED4FF]" />
          <p className="leading-snug">
            <strong>Google Cloud Sync is live.</strong> OTP codes stay hidden from the browser and are never copied to clipboard — they launch directly in your <strong>WhatsApp</strong> or <strong>SMS App</strong>.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 shadow-sm p-5 sm:p-6">
          {step === 'choose' && (
            <div className="space-y-3">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#002E6E] dark:text-white tracking-tight">
                  Sign In to Paytm Sahayak
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  New accounts start fresh with zero sample clutter.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {error}
                </div>
              )}

              {/* Live Firebase Google Sign-In */}
              <button
                type="button"
                disabled={googleBusy}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl p-3.5 bg-[#002E6E] hover:bg-[#001F4D] disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#5ED4FF]" />
                <span>{googleBusy ? 'Connecting to Firebase…' : 'Continue with Google (Live Firestore Sync)'}</span>
              </button>

              <div className="relative py-1 flex items-center justify-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-[11px] font-semibold text-slate-400 bg-white dark:bg-[#101522] shrink-0">
                  OR MOBILE OTP
                </span>
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setStep('form');
                  }}
                  className="w-full text-left rounded-xl p-3.5 bg-slate-50 dark:bg-[#151C2C] hover:bg-sky-50 dark:hover:bg-sky-950/30 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white transition cursor-pointer"
                >
                  <div className="font-display font-bold text-sm">Register with Mobile Number</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Fresh isolated workspace · HMAC-hashed OTP preview
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setStep('form');
                  }}
                  className="w-full text-left rounded-xl p-3.5 bg-slate-50 dark:bg-[#151C2C] hover:bg-sky-50 dark:hover:bg-sky-950/30 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white transition cursor-pointer"
                >
                  <div className="font-display font-bold text-sm">Sign In with Mobile Number</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Sign in using your registered mobile number &amp; OTP
                  </div>
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="text-xs font-semibold text-slate-500 hover:text-[#002E6E] dark:text-slate-400 dark:hover:text-[#5ED4FF] hover:underline cursor-pointer"
                  >
                    Preview app without signing in →
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'form' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setStep('choose');
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>

              <div>
                <h2 className="font-display text-xl font-extrabold text-[#002E6E] dark:text-white">
                  {mode === 'register' ? 'Create Account with Mobile' : 'Sign In with Mobile OTP'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {mode === 'register'
                    ? 'Register your 10-digit Indian mobile number first to sign in securely.'
                    : 'Enter your registered 10-digit mobile number to receive your verification code.'}
                </p>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Verma"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] focus-within:ring-2 focus-within:ring-[#00B9F5] overflow-hidden">
                  <span className="px-3 py-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 text-sm bg-transparent text-slate-900 dark:text-white tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 accent-[#002E6E]"
                  />
                  <span>
                    I understand Paytm Sahayak AI is a hackathon sandbox prototype. No real bank debit or real UPI PIN is ever collected.
                  </span>
                </label>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || phone.length !== 10}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] disabled:opacity-50 text-white font-bold py-3 text-sm transition cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                {busy ? 'Generating encrypted OTP…' : 'Send Encrypted OTP to WhatsApp / SMS'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setLaunchLinks(null);
                  setLaunchedChannel(null);
                  setDeliveryToken(null);
                  setStep('form');
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change number
              </button>

              <div>
                <h2 className="font-display text-xl font-extrabold text-[#002E6E] dark:text-white">
                  Verify 6-Digit Code
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Enter the verification code issued for <span className="font-mono font-semibold">{maskedPhone}</span>.
                </p>
              </div>

              {deliveryToken && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 p-4 text-xs text-emerald-950 dark:text-emerald-100 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-sm">OTP Secured &amp; Hidden From Browser</div>
                      <p className="text-[11.5px] text-emerald-900/80 dark:text-emerald-200/85 mt-0.5 leading-relaxed">
                        Code <span className="font-mono font-bold tracking-widest">••••••</span> is never shown here and <strong>never copied to clipboard</strong>. Tap below to open <strong>WhatsApp</strong> or your <strong>SMS App</strong> directly — your chat opens with the code pre-filled in the message box.
                      </p>
                    </div>
                  </div>
                  {linksLoading || !launchLinks ? (
                    <div className="py-2.5 text-center text-[11.5px] font-semibold text-emerald-800 dark:text-emerald-300">
                      Preparing direct encrypted app links…
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <a
                          href={isMobileDevice ? launchLinks.whatsappNativeUrl : launchLinks.whatsappWebUrl}
                          target={isMobileDevice ? undefined : '_blank'}
                          rel="noopener noreferrer"
                          onClick={() => setLaunchedChannel('whatsapp')}
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center shadow-xs cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Open in WhatsApp</span>
                        </a>
                        <a
                          href={launchLinks.smsUrl}
                          rel="noopener noreferrer"
                          onClick={() => setLaunchedChannel('sms')}
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white dark:bg-[#151C2C] border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold text-xs text-center cursor-pointer"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Open in SMS App</span>
                        </a>
                      </div>

                      {launchedChannel && (
                        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                          <span>
                            {launchedChannel === 'whatsapp'
                              ? `Opening WhatsApp chat for ${maskedPhone}…`
                              : `Opening Messages app for ${maskedPhone}…`}
                          </span>
                          {launchedChannel === 'whatsapp' && (
                            <a
                              href={launchLinks.whatsappWebUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold underline shrink-0"
                            >
                              <span>WhatsApp Web</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {!deliveryToken && (
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/60 p-3 text-xs text-sky-900 dark:text-sky-200">
                  If this number is eligible for {mode === 'register' ? 'registration' : 'sign in'}, check your WhatsApp or SMS messages for the verification code.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  One-Time Password
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] text-[#002E6E] dark:text-[#5ED4FF] focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || otp.length !== 6}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] disabled:opacity-50 text-white font-bold py-3 text-sm transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {busy ? 'Verifying…' : 'Verify & Continue'}
              </button>

              <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                {resendSec > 0 ? (
                  <span>Resend available in {resendSec}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    className="font-semibold text-[#0072CE] dark:text-[#5ED4FF] hover:underline cursor-pointer"
                  >
                    Resend code
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Firebase Rules Enforced
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00B9F5]" />
            Per-User Isolation
          </span>
        </div>
      </div>
    </div>
  );
}
