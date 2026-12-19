import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [phase, setPhase] = useState<'brand' | 'fade'>('brand');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onDone();
      return;
    }
    const t1 = setTimeout(() => setPhase('fade'), 700);
    const t2 = setTimeout(onDone, 980);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      role="status"
      aria-label="Loading Paytm Sahayak AI"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#002E6E] via-[#003E8A] to-[#001B3D] text-white transition-opacity duration-300 cursor-pointer ${
        phase === 'fade' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/10 border border-[#00B9F5]/40 flex items-center justify-center shadow-xl">
          <ShieldCheck className="w-9 h-9 text-[#5ED4FF]" />
        </div>
        <div className="font-display text-4xl font-extrabold tracking-tight leading-none">
          <span>pay</span>
          <span className="text-[#00B9F5]">tm</span>
        </div>
        <p className="text-sm font-semibold text-sky-100/90 tracking-wide">
          Sahayak AI · Think Before You Pay
        </p>
        <div className="mt-2 w-36 h-1 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#00B9F5] animate-pulse" />
        </div>
        <p className="text-[11px] text-sky-200/75 mt-3">
          devSemble Hackathon Sandbox Prototype · Tap anywhere to skip
        </p>
      </div>
    </div>
  );
}
