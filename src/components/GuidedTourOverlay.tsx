import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Lock,
  MessageSquare,
  Mic,
  Pause,
  Plane,
  Play,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import type { AppRoute } from '../types';

interface GuidedTourOverlayProps {
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

const STEP_DURATION_MS = 4500;

const STEPS: Array<{
  title: string;
  body: string;
  Icon: typeof UserCircle2;
  route?: AppRoute;
}> = [
  {
    title: 'Profile Drawer, QR & Referrals',
    body: 'Tap your avatar top-left to view your scannable UPI QR, share the app via WhatsApp/SMS, open Refer & Win, switch Dark/Light mode, or read Important FAQs.',
    Icon: UserCircle2,
  },
  {
    title: 'Voice-to-Pay Mic & Pay Contacts',
    body: 'Tap the HI/EN mic to transcribe speech into the box — it waits for you to tap Send. Open Pay Contacts to import real .vcf/.csv phone contacts or pick from Android.',
    Icon: Mic,
  },
  {
    title: 'Recharge & Bills Directory',
    body: 'Tap View All → under Recharge & Bills to browse 13 searchable categories (Mobile, DTH, FASTag, Gas, Water, Broadband, Credit Card, EMI & Tax).',
    Icon: QrCode,
    route: '/scan',
  },
  {
    title: 'Travel Live Sync & Gold/Silver',
    body: 'Search Flights, Trains, Buses & Hotels with live origin/destination weather, route distance km, and official booking portals. Spot 24K Gold & 999 Silver sync live.',
    Icon: Plane,
    route: '/travel',
  },
  {
    title: 'Free Tools, Deals & Cashback',
    body: 'Check the Credit Score simulator & real Spend Tracker under Free Tools. Explore Deals Marketplace, Gift Vouchers, Cashback offers, and Voucher Safety Check.',
    Icon: Gift,
  },
  {
    title: 'Ask Rakshak AI & Scam Checker',
    body: 'Ask NPCI/UPI, refund, or banking questions in Hindi, Hinglish, or English inside Ask AI. Verify suspicious SMS messages and phishing links under Safety.',
    Icon: MessageSquare,
    route: '/ask',
  },
  {
    title: 'Passbook & Air-Gapped PIN Guard',
    body: 'Every payment passes a Trusted Summary before /secure-pin, where mic, camera & voice cut off instantly. Review receipts in Passbook & consent logs in DPDP Privacy.',
    Icon: Lock,
    route: '/privacy',
  },
];

export function GuidedTourOverlay({ onClose, onNavigate }: GuidedTourOverlayProps) {
  const [idx, setIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progressPct, setProgressPct] = useState(0);
  const current = STEPS[idx];
  const Icon = current.Icon;

  useEffect(() => {
    setProgressPct(0);
    if (!autoPlay) return;

    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / STEP_DURATION_MS) * 100);
      setProgressPct(pct);
      if (elapsed >= STEP_DURATION_MS) {
        window.clearInterval(tick);
        setIdx((prev) => {
          if (prev < STEPS.length - 1) return prev + 1;
          onClose();
          return prev;
        });
      }
    }, 60);

    return () => window.clearInterval(tick);
  }, [idx, autoPlay, onClose]);

  const handleSkipStep = () => {
    if (idx < STEPS.length - 1) setIdx((i) => i + 1);
    else onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Dashboard Tour"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Auto-advance progress bar */}
        <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-[#00B9F5] transition-[width] duration-75 ease-linear"
            style={{ width: `${autoPlay ? progressPct : 100}%` }}
          />
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#0072CE] dark:text-[#5ED4FF]">
                  <Sparkles className="w-3 h-3" />
                  Dashboard Tour · {idx + 1} / {STEPS.length}
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white leading-tight">
                  {current.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                aria-label={autoPlay ? 'Pause auto tour' : 'Resume auto tour'}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151C2C] cursor-pointer"
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoPlay ? 'Pause' : 'Auto'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Skip all tour steps"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{current.body}</p>

          {/* Progress dots */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Go to step ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === idx ? 'w-7 bg-[#002E6E] dark:bg-[#00B9F5]' : 'w-2 bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
            {current.route && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate(current.route!);
                }}
                className="text-xs font-bold text-[#0072CE] dark:text-[#5ED4FF] hover:underline cursor-pointer whitespace-nowrap"
              >
                Open section
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => setIdx((i) => i - 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white px-2 py-2 cursor-pointer"
              >
                Skip All
              </button>
            </div>

            <button
              type="button"
              onClick={handleSkipStep}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white font-bold text-xs cursor-pointer shrink-0"
            >
              {idx === STEPS.length - 1 && <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />}
              {idx === STEPS.length - 1 ? 'Start Using App' : 'Skip →'}
              {idx < STEPS.length - 1 && <ArrowRight className="w-3.5 h-3.5 hidden" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
