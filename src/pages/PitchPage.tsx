import { ArrowRight, BrainCircuit, Play, QrCode, ShieldCheck, Store, Target, TrendingUp, Users } from 'lucide-react';
import type { AppRoute } from '../types';

interface PitchPageProps {
  onNavigate: (route: AppRoute) => void;
}

const SECTIONS = [
  {
    index: '01',
    title: 'Team & Theme',
    Icon: Users,
    body: 'Theme 1 — Payments: Win Acceptance and Engagement. Built as a working full-stack prototype covering all three focus areas: winning the merchant’s payment mix under chargeable MDR, bringing the next 100 million Tier 3–4 Indians online with vernacular trust, and giving users a weekly habit across payments, credit, insurance, and savings.',
  },
  {
    index: '02',
    title: 'Customer & Problem',
    Icon: Target,
    body: 'First-time digital users in Tier 3–4 towns hesitate before scanning QR codes or paying unknown links because phishing SMS, fake payment screenshots, and complex English checkout screens destroy trust. Small merchants worry about unpredictable MDR charges once fee frameworks apply.',
  },
  {
    index: '03',
    title: 'The Idea & Core AI',
    Icon: BrainCircuit,
    body: 'Paytm Sahayak AI embeds an intelligence layer inside the familiar Paytm super-app flow — if AI is removed, the product stops working. Voice-to-Pay parses Hindi, Hinglish, and English commands into contact-disambiguated intents; the Camera Scanner reads live QR & banking bills to surface bank-verified names, tamper alerts, and TTS readouts; and the Merchant Analyst answers revenue & MDR questions conversationally while hard security rules stay strictly deterministic and PIN entry stays air-gapped.',
  },
  {
    index: '04',
    title: 'Size of Prize & Capture',
    Icon: TrendingUp,
    body: 'Over 100M+ semi-urban & rural first-time UPI users plus 38M+ Indian merchant QR endpoints represent a multi-billion-dollar annual acceptance & cross-sell opportunity. Capturing 3–5% incremental retention via trusted vernacular AI onboarding, Gold Round-Up streaks, and weekly bill reminders drives measurable high-margin credit, insurance, and SIP conversion over 12–24 months.',
  },
  {
    index: '05',
    title: 'Right to Win (Why Paytm)',
    Icon: Store,
    body: 'Paytm already owns India’s deepest physical merchant QR + Soundbox footprint, high-frequency utility billers, travel rails, and direct partner UPI handles (@ptsbi, @pthdfc, @ptyes, @ptaxis). Layering Sahayak AI onto that existing distribution turns every QR scan and bill alert into a safe, habitual relationship.',
  },
];

export function PitchPage({ onNavigate }: PitchPageProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-6">
      <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#002E6E] via-[#003E8A] to-[#0072CE] text-white p-6 sm:p-8 shadow-md">
        <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#5ED4FF]">
          devSemble Stage 01 · Working Prototype Pitch
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight mt-2 text-balance">
          Payments: Win Acceptance & Engagement
        </h1>
        <p className="text-sm text-sky-100/90 mt-2 max-w-2xl leading-relaxed">
          Paytm Sahayak AI turns trust, vernacular clarity, and weekly micro-habits into measurable acceptance revenue — with core AI wired end-to-end across scan, voice, safety, and merchant analytics.
        </p>
        <div className="flex flex-wrap gap-3 mt-5">
          <button
            type="button"
            onClick={() => onNavigate('/scan')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] text-[#001B3D] font-bold px-4 py-2.5 text-xs sm:text-sm cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Try QR & Doc Scanner
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/intro')}
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Play 3D Auto Tour
          </button>
        </div>
      </div>

      {/* 5-Point devSemble Proposal Grid */}
      <div className="space-y-4">
        {SECTIONS.map(({ index, title, Icon, body }) => (
          <article
            key={index}
            className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row gap-4"
          >
            <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:w-20 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-[#151C2C] text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <span className="font-mono text-xs font-bold text-slate-400">{index}</span>
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white">
                {title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {body}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* Security Architecture Proof Bar */}
      <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display font-bold text-sm text-emerald-950 dark:text-emerald-100">
              Built on Zero-Trust & Air-Gapped Security
            </h3>
            <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80 mt-0.5">
              Firebase Firestore owner-isolated rules · UUID idempotency · Prompt-injection refusal · Air-gapped PIN screen (zero AI, mic, camera, or TTS) · Deterministic MDR & exact paise math.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/business')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#002E6E] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
        >
          <span>Inspect Merchant Hub</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
