import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Play, ShieldCheck, SkipForward } from 'lucide-react';
import { RakshakLogo } from '../RakshakLogo';
import { mountDigitalCity, type SceneController } from './DigitalCityScene';
import type { AppRoute } from '../../types';

interface RakshakIntroProps {
  onNavigate: (route: AppRoute) => void;
  onExploreDemo: () => void;
  onStartDashboardTour?: () => void;
  autoFinishToAuth?: boolean;
}

const SCENES = [
  {
    step: '01',
    title: 'Every payment tells a story.',
    subtitle: 'Enter the Rakshak Digital City — where everyday QR scans, chai stops, and transfers stay protected.',
    progress: 0,
  },
  {
    step: '02',
    title: 'A connected digital street.',
    subtitle: 'Inspired by real Indian neighborhoods, built for fast payments without blind trust.',
    progress: 0.34,
  },
  {
    step: '03',
    title: 'Pause. Verify. Proceed.',
    subtitle: 'Inspect merchant QR standees and bank-verified names before confirming a single rupee.',
    cta: 'Explore QR Safety',
    ctaRoute: '/scan' as AppRoute,
    progress: 0.68,
  },
  {
    step: '04',
    title: 'Think Before You Pay.',
    subtitle: 'Intelligent banking guidance, live market sync, and air-gapped PIN protection — starting cleanly with your account.',
    progress: 1.0,
  },
];

export function RakshakIntro({
  onNavigate,
  onExploreDemo,
  onStartDashboardTour,
  autoFinishToAuth = false,
}: RakshakIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctrl = mountDigitalCity(containerRef.current, () => setWebglFailed(true));
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
    controllerRef.current?.setTargetProgress(SCENES[sceneIndex].progress);
  }, [sceneIndex, reducedMotion]);

  // Auto-advance once across all 4 scenes and ALWAYS finish on Login/Register (/auth) — never loop back to Scene 01
  useEffect(() => {
    if (!autoPlay || reducedMotion) return;
    const timer = window.setTimeout(() => {
      if (sceneIndex < SCENES.length - 1) {
        setSceneIndex(sceneIndex + 1);
      } else {
        setAutoPlay(false);
        onNavigate('/auth');
      }
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [autoPlay, reducedMotion, sceneIndex, onNavigate]);

  // Smooth wheel & keyboard navigation across scenes
  useEffect(() => {
    let locked = false;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 28 || locked) return;
      locked = true;
      setAutoPlay(false);
      setSceneIndex((prev) =>
        e.deltaY > 0 ? Math.min(SCENES.length - 1, prev + 1) : Math.max(0, prev - 1)
      );
      setTimeout(() => {
        locked = false;
      }, 480);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        setAutoPlay(false);
        setSceneIndex((prev) => Math.min(SCENES.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        setAutoPlay(false);
        setSceneIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape') {
        onNavigate('/auth');
      }
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [onNavigate]);

  const active = SCENES[sceneIndex];

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#0a1326] text-white select-none">
      {/* Three.js WebGL Mount — strictly NO backdrop-blur layered over canvas */}
      {!webglFailed && !reducedMotion ? (
        <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden="true" />
      ) : (
        <div
          className="absolute inset-0 z-0 bg-gradient-to-b from-[#070A12] via-[#0b1f3d] to-[#002D62]"
          aria-hidden="true"
        >
          <div className="dark-grid-bg absolute inset-0 opacity-60" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20">
            <ShieldCheck className="w-72 h-72 text-[#62CFFF]" />
          </div>
        </div>
      )}

      {/* Subtle top & bottom gradient scrims for crisp text readability (no blur!) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070A12]/85 to-transparent z-10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-[#070A12] via-[#070A12]/85 to-transparent z-10" />

      {/* Header bar */}
      <div className="relative z-20 flex items-center justify-between px-5 sm:px-8 pt-5 gap-2">
        <RakshakLogo invert subtitle="Auto-Replay Product Tour" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap"
          >
            <Play className={`w-3.5 h-3.5 ${autoPlay ? 'text-[#5ED4FF]' : 'text-slate-300'}`} />
            {autoPlay ? 'Auto-Replay On' : 'Auto-Replay Paused'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/auth')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Skip to Login
          </button>
        </div>
      </div>

      {/* Bottom Storytelling Panel */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-5 sm:px-10 pb-8 sm:pb-10">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2 text-[#7CE0FF] text-xs font-mono uppercase tracking-[0.18em] mb-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            <span>Scene {active.step}</span>
            <span className="h-px w-8 bg-[#62CFFF]/80" />
            <span>Paytm Sahayak Digital City</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
            {active.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
            {active.subtitle}
          </p>

          {/* Controls */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {sceneIndex < SCENES.length - 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setSceneIndex((p) => Math.min(SCENES.length - 1, p + 1))}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] text-[#001B3D] font-bold px-5 py-3 text-sm transition cursor-pointer"
                >
                  Next Scene
                  <ChevronDown className="w-4 h-4 -rotate-90" />
                </button>
                {active.cta && active.ctaRoute && (
                  <button
                    type="button"
                    onClick={() => onNavigate(active.ctaRoute!)}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-4 py-3 text-sm transition cursor-pointer"
                  >
                    {active.cta}
                  </button>
                )}
                {sceneIndex === 2 && onStartDashboardTour && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      onStartDashboardTour();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#001B3D] font-extrabold px-4 py-3 text-sm transition cursor-pointer"
                  >
                    Interactive Dashboard Tour →
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/auth')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] text-[#001B3D] font-bold px-5 py-3 text-sm transition cursor-pointer"
                >
                  Register / Sign In
                  <ArrowRight className="w-4 h-4" />
                </button>
                {onStartDashboardTour && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      onStartDashboardTour();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#001B3D] font-bold px-4 py-3 text-sm transition cursor-pointer"
                  >
                    Interactive Dashboard Tour →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSceneIndex(0);
                    setAutoPlay(true);
                  }}
                  className="text-xs font-semibold text-sky-300 hover:text-white px-2 py-2 cursor-pointer"
                >
                  Replay Tour
                </button>
              </>
            )}
          </div>

          {/* Scene progress indicators */}
          <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Intro scene progress">
            {SCENES.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                role="tab"
                aria-selected={idx === sceneIndex}
                aria-label={`Scene ${s.step}: ${s.title}`}
                onClick={() => setSceneIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === sceneIndex ? 'w-10 bg-[#62CFFF]' : 'w-4 bg-white/30 hover:bg-white/55'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
