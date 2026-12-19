import { useEffect, useState } from 'react';
import {
  BarChart3,
  Home,
  MessageSquare,
  Presentation,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { AppRoute } from '../types';

interface BottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const ITEMS: Array<{ route: AppRoute; label: string; Icon: typeof Home }> = [
  { route: '/', label: 'Home', Icon: Home },
  { route: '/safety', label: 'Safety', Icon: ShieldCheck },
  { route: '/ask', label: 'Ask AI', Icon: MessageSquare },
  { route: '/overview', label: 'Overview', Icon: BarChart3 },
  { route: '/pitch', label: 'Pitch', Icon: Presentation },
];

export function BottomNav({ currentRoute, onNavigate }: BottomNavProps) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY + 24 && y > 100) {
        setCompact(true);
      } else if (y < lastY - 16 || y < 50) {
        setCompact(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Iconic Paytm-style floating deep-navy Scan QR capsule (hidden on /ask so chat stays unobstructed) */}
      {currentRoute !== '/ask' && (
        <button
          type="button"
          onClick={() => onNavigate('/scan')}
          aria-label="Scan QR Code"
          className={`fixed z-40 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-7 bottom-[72px] lg:bottom-7 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#0055B3] via-[#00347A] to-[#001D4A] text-white font-bold shadow-[0_10px_28px_rgba(0,46,110,0.48)] border border-[#5ED4FF]/45 transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-[0.98] ${
            compact ? 'px-4 py-2.5 text-xs' : 'px-6 py-3 text-sm'
          }`}
        >
          <QrCode className="w-5 h-5 shrink-0" />
          <span>Scan QR</span>
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0b101d]/95 border-t border-slate-200/90 dark:border-slate-800/90 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {ITEMS.map(({ route, label, Icon }) => {
            const active = currentRoute === route;
            return (
              <button
                key={route}
                type="button"
                onClick={() => onNavigate(route)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition cursor-pointer ${
                  active
                    ? 'text-[#002E6E] dark:text-[#5ED4FF]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-[19px] h-[19px] ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
