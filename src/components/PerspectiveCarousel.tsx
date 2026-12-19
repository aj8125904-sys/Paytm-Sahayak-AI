import { useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Lock,
  MessageSquareWarning,
  Plane,
  QrCode,
  ShieldAlert,
  Sparkles,
  CalendarClock,
} from 'lucide-react';
import type { AppRoute } from '../types';

interface PosterItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  route: AppRoute;
  cta: string;
  gradient: string;
  Icon: typeof QrCode;
}

const POSTERS: PosterItem[] = [
  {
    id: 'qr',
    tag: 'QR Safety',
    title: 'Pause. Verify. Proceed.',
    subtitle: 'Decode merchant QR codes and inspect bank-verified names before paying.',
    route: '/scan',
    cta: 'Open QR Scanner',
    gradient: 'from-[#002D62] via-[#004e9c] to-[#009ad8]',
    Icon: QrCode,
  },
  {
    id: 'message',
    tag: 'Message Safety',
    title: 'Spot Scam SMS in Seconds',
    subtitle: 'Detect fake KYC warnings, urgency traps, OTP theft, and phishing links.',
    route: '/safety',
    cta: 'Analyse Message',
    gradient: 'from-[#1e1b4b] via-[#3730a3] to-[#6366f1]',
    Icon: MessageSquareWarning,
  },
  {
    id: 'travel',
    tag: 'Live Sync',
    title: 'Real-Time Flights & Trains',
    subtitle: 'Live web-grounded schedules, operators, and fare estimates with source links.',
    route: '/travel',
    cta: 'Search Travel',
    gradient: 'from-[#064e3b] via-[#047857] to-[#0ea5e9]',
    Icon: Plane,
  },
  {
    id: 'ask',
    tag: 'Voice & Chat',
    title: 'Ask Rakshak AI',
    subtitle: 'Talk or type in English, Hindi, or Hinglish for instant payment safety advice.',
    route: '/ask',
    cta: 'Start Chat',
    gradient: 'from-[#0f172a] via-[#1e3a8a] to-[#0284c7]',
    Icon: Sparkles,
  },
  {
    id: 'quiz',
    tag: 'Awareness',
    title: 'Scam Awareness Check',
    subtitle: 'Practice identifying real Indian UPI traps and earn verified milestones.',
    route: '/safety',
    cta: 'Take Quiz',
    gradient: 'from-[#7c2d12] via-[#b45309] to-[#d97706]',
    Icon: ShieldAlert,
  },
  {
    id: 'privacy',
    tag: 'DPDP Control',
    title: 'Your Privacy Ledger',
    subtitle: 'Manage consent preferences, export activity, or clear personal history.',
    route: '/privacy',
    cta: 'Review Privacy',
    gradient: 'from-[#134e4a] via-[#0f766e] to-[#0d9488]',
    Icon: Lock,
  },
  {
    id: 'receipt',
    tag: 'Verification',
    title: 'Receipt & Bill Inspector',
    subtitle: 'Defend against tampered screenshots and prompt-injection payloads.',
    route: '/scan',
    cta: 'Scan Document',
    gradient: 'from-[#312e81] via-[#4c1d95] to-[#7c3aed]',
    Icon: FileSearch,
  },
  {
    id: 'reminders',
    tag: 'Smart Alerts',
    title: 'Bill & Payment Reminders',
    subtitle: 'Stay ahead of GST filings, rent, utilities, and supplier due dates.',
    route: '/business',
    cta: 'Manage Alerts',
    gradient: 'from-[#1e293b] via-[#334155] to-[#0066CC]',
    Icon: CalendarClock,
  },
];

interface PerspectiveCarouselProps {
  onNavigate: (route: AppRoute) => void;
}

export function PerspectiveCarousel({ onNavigate }: PerspectiveCarouselProps) {
  const [active, setActive] = useState(0);
  const startXRef = useRef<number | null>(null);

  const prev = () => setActive((i) => (i - 1 + POSTERS.length) % POSTERS.length);
  const next = () => setActive((i) => (i + 1) % POSTERS.length);

  const getOffset = (idx: number) => {
    let diff = idx - active;
    if (diff > POSTERS.length / 2) diff -= POSTERS.length;
    if (diff < -POSTERS.length / 2) diff += POSTERS.length;
    return diff;
  };

  return (
    <section aria-label="Featured safety highlights" className="relative select-none">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#002D62] dark:text-white">
            Safety Spotlight
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Swipe or browse interactive Rakshak AI journeys
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous spotlight card"
            className="p-2 rounded-lg bg-white dark:bg-[#151C2C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next spotlight card"
            className="p-2 rounded-lg bg-white dark:bg-[#151C2C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Perspective Stage */}
      <div
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') next();
          if (e.key === 'ArrowLeft') prev();
        }}
        onPointerDown={(e) => {
          startXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (startXRef.current === null) return;
          const dx = e.clientX - startXRef.current;
          startXRef.current = null;
          if (dx < -45) next();
          else if (dx > 45) prev();
        }}
        className="relative h-56 sm:h-60 overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#00B9F5]/40 rounded-2xl"
      >
        {POSTERS.map((poster, idx) => {
          const offset = getOffset(idx);
          if (Math.abs(offset) > 2) return null;
          const isCenter = offset === 0;
          const Icon = poster.Icon;
          const translateX = offset * 76;
          const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.86 : 0.72;
          const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.58 : 0.25;
          const zIndex = 10 - Math.abs(offset);

          return (
            <div
              key={poster.id}
              onClick={() => (isCenter ? onNavigate(poster.route) : setActive(idx))}
              style={{
                transform: `translate(-50%, -50%) translateX(${translateX}%) scale(${scale})`,
                opacity,
                zIndex,
              }}
              className={`absolute left-1/2 top-1/2 w-[78%] sm:w-[58%] md:w-[44%] h-48 sm:h-52 rounded-2xl bg-gradient-to-br ${poster.gradient} p-5 text-white shadow-xl transition-all duration-300 ease-out cursor-pointer flex flex-col justify-between overflow-hidden`}
            >
              <div className="pointer-events-none absolute -right-8 -bottom-8 opacity-20">
                <Icon className="w-36 h-36" />
              </div>
              <div className={`relative z-10 transition-opacity duration-200 ${isCenter ? 'opacity-100' : 'opacity-0'}`}>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-200/90 mb-1.5">
                  {poster.tag}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                  {poster.title}
                </h3>
                <p className="mt-1.5 text-xs text-white/85 leading-relaxed line-clamp-2">
                  {poster.subtitle}
                </p>
              </div>
              <div className={`relative z-10 flex items-center gap-1.5 text-xs font-bold text-white transition-opacity duration-200 ${isCenter ? 'opacity-100' : 'opacity-0'}`}>
                <span>{poster.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Dots */}
      <div className="flex items-center justify-center gap-1.5 mt-3">
        {POSTERS.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            aria-label={`View ${p.title}`}
            onClick={() => setActive(idx)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              idx === active
                ? 'w-6 bg-[#002D62] dark:bg-[#62CFFF]'
                : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
