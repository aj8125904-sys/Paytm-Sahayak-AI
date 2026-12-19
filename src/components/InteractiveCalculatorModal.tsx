import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  Gift,
  ShieldCheck,
  Sparkles,
  Tag,
  TicketPercent,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { apiSplitBill, type LiveMetalRates } from '../utils/api';
import type { PendingPayment, TransactionRecord } from '../types';

export type CalculatorKind =
  | 'gold-daily'
  | 'silver-daily'
  | 'gold-buy'
  | 'gold-roundup'
  | 'loan-emi'
  | 'sip-21'
  | 'car-insurance'
  | 'bike-insurance'
  | 'postpaid'
  | 'stocks'
  | 'credit-card'
  | 'receive-money'
  | 'split-bills'
  | 'pocket-money'
  | 'credit-score'
  | 'spend-tracker'
  | 'deals-hub'
  | 'gift-vouchers'
  | 'cashback-offers'
  | 'safety-guide';

interface InteractiveCalculatorModalProps {
  kind: CalculatorKind;
  userHandle?: string;
  metalRates?: LiveMetalRates | null;
  transactions?: TransactionRecord[];
  onClose: () => void;
  onStartPracticePayment: (payment: PendingPayment) => void;
}

const META: Record<CalculatorKind, { title: string; subtitle: string }> = {
  'gold-daily': {
    title: 'Save Gold Daily (24K)',
    subtitle: 'Illustrative micro-savings estimator — practice flow only, no real gold purchased.',
  },
  'silver-daily': {
    title: 'Save Silver Daily (999)',
    subtitle: 'Daily silver savings goal planner with habit streak tracking.',
  },
  'gold-buy': {
    title: 'Save in Gold (One-Time)',
    subtitle: 'Estimate 24K grams using live international spot rate converted to INR/gram.',
  },
  'gold-roundup': {
    title: 'Gold Round-Up Simulator',
    subtitle: 'See how rounding up daily UPI spends to ₹10 / ₹50 builds a gold savings habit.',
  },
  'loan-emi': {
    title: 'Personal Loan EMI Calculator',
    subtitle: 'Instant transparent EMI, interest & total repayment math.',
  },
  'sip-21': {
    title: '₹21 रोज़ SIP Calculator',
    subtitle: 'Habit-first mutual fund SIP illustrator for Tier 3–4 first-time investors.',
  },
  'car-insurance': {
    title: 'Car Insurance Estimator',
    subtitle: 'Indicative annual premium estimate before visiting an IRDAI-licensed insurer.',
  },
  'bike-insurance': {
    title: 'Bike Insurance Estimator',
    subtitle: 'Third-party & comprehensive estimate for two-wheelers.',
  },
  postpaid: {
    title: 'Postpaid Limit & Spend Check',
    subtitle: 'Illustrative BNPL eligibility & zero-fee repayment reminder.',
  },
  stocks: {
    title: 'Stocks & ETF Starter Planner',
    subtitle: 'Educational index SIP illustration (no live stock tips or trading).',
  },
  'credit-card': {
    title: 'Credit Card Match Check',
    subtitle: 'Estimate reward fit based on your monthly bill spend.',
  },
  'receive-money': {
    title: 'Receive Money via UPI',
    subtitle: 'Share your partner UPI handle safely — never enter your PIN to receive money.',
  },
  'split-bills': {
    title: 'Split Bills (Exact Paise Math)',
    subtitle: 'Server-verified paise splitter so zero rupees vanish in rounding.',
  },
  'pocket-money': {
    title: 'Pocket Money / UPI Circle',
    subtitle: 'Plan a safe weekly family transfer limit with scam-alert protection.',
  },
  'credit-score': {
    title: 'Credit Score Simulator (CIBIL)',
    subtitle: 'Estimate how payment discipline affects your 300–900 score. Zero bureau pull performed.',
  },
  'spend-tracker': {
    title: 'Track Your Spends (Live Passbook)',
    subtitle: 'Real category breakdown computed solely from your recorded session & cloud history.',
  },
  'deals-hub': {
    title: 'Deals & Offers Marketplace',
    subtitle: 'Browse curated official category offers & copy verified coupon reminders.',
  },
  'gift-vouchers': {
    title: 'Gift Vouchers Store',
    subtitle: 'Choose a brand voucher & amount to review safely in practice checkout.',
  },
  'cashback-offers': {
    title: 'Cashback & Scratch Offers',
    subtitle: 'Your real activity-based reward tracker plus an interactive practice scratch card.',
  },
  'safety-guide': {
    title: 'Voucher & Offer Safety Guide',
    subtitle: 'Standalone checklist to spot fake cashback, lottery, and gift-card scams.',
  },
};

export function InteractiveCalculatorModal({
  kind,
  userHandle = 'sahayakdemo@ptsbi',
  metalRates = null,
  transactions = [],
  onClose,
  onStartPracticePayment,
}: InteractiveCalculatorModalProps) {
  const info = META[kind];

  // Gold / SIP / Loan / Insurance states
  const [dailyAmt, setDailyAmt] = useState(kind === 'sip-21' ? 21 : 50);
  const [years, setYears] = useState(3);
  const [oneTimeAmt, setOneTimeAmt] = useState(500);
  const [txnsPerWeek, setTxnsPerWeek] = useState(14);
  const [roundStep, setRoundStep] = useState<10 | 50>(10);

  const [loanAmt, setLoanAmt] = useState(100000);
  const [loanRate, setLoanRate] = useState(13.5);
  const [loanMonths, setLoanMonths] = useState(24);

  const [vehicleValue, setVehicleValue] = useState(kind === 'bike-insurance' ? 85000 : 650000);
  const [zeroDep, setZeroDep] = useState(true);

  const [monthlySpend, setMonthlySpend] = useState(15000);

  // Split bills
  const [splitTotal, setSplitTotal] = useState('1000');
  const [splitCount, setSplitCount] = useState(3);
  const [splitResult, setSplitResult] = useState<null | {
    totalFormatted: string;
    shares: Array<{ participant: number; label: string; formatted: string }>;
  }>(null);
  const [splitError, setSplitError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Deals, Vouchers & Cashback states
  const [dealCategory, setDealCategory] = useState<'All' | 'Flights' | 'Bills' | 'Food' | 'Shopping'>('All');
  const [copiedPromo, setCopiedPromo] = useState<string | null>(null);
  const [selectedVoucherBrand, setSelectedVoucherBrand] = useState('Amazon Pay');
  const [voucherAmount, setVoucherAmount] = useState(500);
  const [cardScratched, setCardScratched] = useState(false);

  const emiData = useMemo(() => {
    const r = loanRate / 12 / 100;
    const emi =
      r > 0
        ? (loanAmt * r * Math.pow(1 + r, loanMonths)) / (Math.pow(1 + r, loanMonths) - 1)
        : loanAmt / loanMonths;
    const total = emi * loanMonths;
    return { emi: Math.round(emi), total: Math.round(total), interest: Math.round(total - loanAmt) };
  }, [loanAmt, loanRate, loanMonths]);

  const sipData = useMemo(() => {
    const monthly = dailyAmt * 30;
    const n = years * 12;
    const r = 0.11 / 12; // illustrative 11% p.a. historical equity benchmark
    const invested = monthly * n;
    const fv = monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    return { monthly, invested: Math.round(invested), estimated: Math.round(fv), gain: Math.round(fv - invested) };
  }, [dailyAmt, years]);

  // Credit score simulator states
  const [onTimePct, setOnTimePct] = useState(98);
  const [utilizationPct, setUtilizationPct] = useState(24);
  const [creditAgeYears, setCreditAgeYears] = useState(4);
  const [hardInquiries, setHardInquiries] = useState(1);

  const goldEst = useMemo(() => {
    const isSilver = kind === 'silver-daily';
    const spotRate = isSilver
      ? metalRates?.silver999PerGramInr ?? 95
      : metalRates?.gold24kPerGramInr ?? 7850;
    const gstRate = isSilver
      ? metalRates?.silver999WithGstPerGramInr ?? Math.round(spotRate * 1.03 * 100) / 100
      : metalRates?.gold24kWithGstPerGramInr ?? Math.round(spotRate * 1.03 * 100) / 100;
    const invested = kind === 'gold-buy' ? oneTimeAmt : dailyAmt * 30 * years * 12;
    const grams = invested / gstRate;
    const spotGrams = invested / spotRate;
    return { spotRate, gstRate, invested, grams, spotGrams, isLive: Boolean(metalRates?.isLive) };
  }, [kind, oneTimeAmt, dailyAmt, years, metalRates]);

  const roundUpMonthly = useMemo(() => {
    const avgSpare = roundStep === 10 ? 4.5 : 22.5;
    return Math.round(txnsPerWeek * 4.33 * avgSpare);
  }, [txnsPerWeek, roundStep]);

  const creditScore = useMemo(() => {
    // Weighted transparent educational model (300 to 900)
    const payPart = (onTimePct / 100) * 210; // 35%
    const utilPart = Math.max(0, 1 - utilizationPct / 100) * 180; // 30%
    const agePart = Math.min(1, creditAgeYears / 10) * 90; // 15%
    const inqPenalty = Math.min(60, hardInquiries * 14); // 10%
    const baseMix = 120; // account mix baseline
    const score = Math.round(Math.max(300, Math.min(900, 300 + payPart + utilPart + agePart + baseMix - inqPenalty)));
    const band =
      score >= 780
        ? { label: 'Excellent', color: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' }
        : score >= 700
          ? { label: 'Good', color: 'text-sky-600 dark:text-sky-400', bar: 'bg-[#00B9F5]' }
          : score >= 620
            ? { label: 'Fair', color: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' }
            : { label: 'Needs Attention', color: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500' };
    return { score, band, pct: Math.round(((score - 300) / 600) * 100) };
  }, [onTimePct, utilizationPct, creditAgeYears, hardInquiries]);

  const spendSummary = useMemo(() => {
    const debits = transactions.filter((t) => t.direction !== 'CREDIT');
    const total = debits.reduce((sum, t) => sum + (t.totalDebited || t.amount), 0);
    const byCat = new Map<string, number>();
    for (const t of debits) {
      const cat = t.category || 'General';
      byCat.set(cat, (byCat.get(cat) || 0) + (t.totalDebited || t.amount));
    }
    const categories = Array.from(byCat.entries())
      .map(([name, amount]) => ({ name, amount, share: total > 0 ? Math.round((amount / total) * 100) : 0 }))
      .sort((a, b) => b.amount - a.amount);
    return { total, count: debits.length, categories };
  }, [transactions]);

  const insuranceEst = useMemo(() => {
    const base = kind === 'bike-insurance' ? vehicleValue * 0.022 : vehicleValue * 0.028;
    const tp = kind === 'bike-insurance' ? 714 : 3416;
    const addOn = zeroDep ? Math.round(base * 0.25) : 0;
    return { ownDamage: Math.round(base), thirdParty: tp, addOn, total: Math.round(base + tp + addOn) };
  }, [kind, vehicleValue, zeroDep]);

  const handleSplitSubmit = async () => {
    setSplitError(null);
    try {
      const data = await apiSplitBill(splitTotal, splitCount);
      setSplitResult({ totalFormatted: data.totalFormatted, shares: data.shares });
    } catch (err) {
      setSplitError(err instanceof Error ? err.message : 'Unable to split bill.');
    }
  };

  const handlePracticeAction = (amount: number, payeeName: string, upiId: string, category: string) => {
    onClose();
    onStartPracticePayment({
      id: `calc-${Date.now()}`,
      payeeName,
      bankVerifiedName: payeeName.toUpperCase(),
      upiId,
      amount: Math.max(1, Math.round(amount)),
      channel: category === 'Pocket Money' ? 'P2P' : 'P2M',
      category,
      note: `${info.title} (Sandbox review)`,
      isNewPayee: false,
      risk: {
        score: 8,
        level: 'LOW',
        reasonCodes: ['VERIFIED_SANDBOX_FLOW'],
        explanation: 'Deterministic practice check passed — zero real bank debit.',
        requiresExtraConfirm: false,
      },
      fee: {
        amount: Math.max(1, Math.round(amount)),
        channel: category === 'Pocket Money' ? 'P2P' : 'P2M',
        fee: 0,
        totalPayable: Math.max(1, Math.round(amount)),
        ratePercent: 0,
        capped: false,
        frameworkLive: false,
        reason: 'Sandbox practice flow — ₹0 real fee charged.',
      },
      matchExplanation: `Practice confirmation for ${info.title}.`,
      source: 'bill',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calc-modal-title"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 bg-white dark:bg-[#101522] flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 id="calc-modal-title" className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white">
              {info.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{info.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* GOLD / SILVER */}
          {(kind === 'gold-daily' || kind === 'silver-daily' || kind === 'gold-buy') && (
            <div className="space-y-4">
              {kind === 'gold-buy' ? (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-600 dark:text-slate-300">One-Time Amount</span>
                    <span className="font-mono text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">
                      ₹{oneTimeAmt.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={25000}
                    step={100}
                    value={oneTimeAmt}
                    onChange={(e) => setOneTimeAmt(Number(e.target.value))}
                    className="w-full accent-[#002E6E] dark:accent-[#00B9F5]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600 dark:text-slate-300">Daily Saving</span>
                      <span className="font-mono text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">₹{dailyAmt}/day</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={500}
                      step={10}
                      value={dailyAmt}
                      onChange={(e) => setDailyAmt(Number(e.target.value))}
                      className="w-full accent-[#002E6E] dark:accent-[#00B9F5]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600 dark:text-slate-300">Duration</span>
                      <span className="font-mono text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">{years} year(s)</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={years}
                      onChange={(e) => setYears(Number(e.target.value))}
                      className="w-full accent-[#002E6E] dark:accent-[#00B9F5]"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 p-3.5">
                  <div className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">Total Saved</div>
                  <div className="font-mono text-lg font-extrabold text-amber-950 dark:text-amber-100 tabular-nums">
                    ₹{goldEst.invested.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/50 p-3.5">
                  <div className="text-[11px] text-[#002E6E] dark:text-[#5ED4FF] font-semibold">
                    Est. Grams incl. 3% GST ({kind === 'silver-daily' ? '999 Silver' : '24K Gold'})
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#002E6E] dark:text-white tabular-nums">
                    {goldEst.grams.toFixed(3)} g
                  </div>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-700/70 p-3 space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <span className={`w-2 h-2 rounded-full ${goldEst.isLive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                    {goldEst.isLive ? 'Live Spot Rate' : 'Reference Estimate'}
                  </span>
                  <span className="font-mono font-bold text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">
                    ₹{goldEst.spotRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/g
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>With 3% India GST</span>
                  <span className="font-mono tabular-nums">
                    ₹{goldEst.gstRate.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/g
                  </span>
                </div>
                {metalRates?.updatedAt && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                    Source: {metalRates.source} · Synced {new Date(metalRates.updatedAt).toLocaleTimeString('en-IN')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  handlePracticeAction(
                    kind === 'gold-buy' ? oneTimeAmt : dailyAmt,
                    kind === 'silver-daily' ? 'Digital Silver Vault (Practice)' : 'Digital Gold Vault (Practice)',
                    'goldvault@ptsbi',
                    'Gold & Silver'
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white font-bold text-sm cursor-pointer"
              >
                <Coins className="w-4 h-4 text-amber-300" />
                Practice Save ₹{(kind === 'gold-buy' ? oneTimeAmt : dailyAmt).toLocaleString('en-IN')}
              </button>
            </div>
          )}

          {/* GOLD ROUND-UP */}
          {kind === 'gold-roundup' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {([10, 50] as const).map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setRoundStep(step)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      roundStep === step
                        ? 'bg-[#002E6E] text-white border-[#002E6E]'
                        : 'bg-slate-50 dark:bg-[#151C2C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Round to nearest ₹{step}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Weekly UPI Payments</span>
                  <span className="font-mono text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">{txnsPerWeek} txns/wk</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={txnsPerWeek}
                  onChange={(e) => setTxnsPerWeek(Number(e.target.value))}
                  className="w-full accent-[#002E6E] dark:accent-[#00B9F5]"
                />
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-4 text-center">
                <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">Projected Monthly Spare Change</div>
                <div className="font-mono text-3xl font-extrabold text-[#002E6E] dark:text-white tabular-nums mt-1">
                  ₹{roundUpMonthly.toLocaleString('en-IN')} / mo
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                  ≈ ₹{(roundUpMonthly * 12).toLocaleString('en-IN')} / yr
                  {metalRates?.gold24kWithGstPerGramInr
                    ? ` · ~${(roundUpMonthly / metalRates.gold24kWithGstPerGramInr).toFixed(3)} g 24K gold/mo (live + 3% GST)`
                    : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handlePracticeAction(Math.max(10, roundStep), 'Gold Round-Up Rule', 'goldroundup@ptsbi', 'Gold Round-Up')}
                className="w-full py-3 rounded-xl bg-[#002E6E] text-white font-bold text-sm cursor-pointer"
              >
                Enable Sandbox Round-Up
              </button>
            </div>
          )}

          {/* LOAN EMI */}
          {kind === 'loan-emi' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Loan Amount</span>
                  <span className="font-mono tabular-nums">₹{loanAmt.toLocaleString('en-IN')}</span>
                </div>
                <input type="range" min={20000} max={500000} step={10000} value={loanAmt} onChange={(e) => setLoanAmt(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Annual Interest Rate</span>
                  <span className="font-mono tabular-nums">{loanRate}% p.a.</span>
                </div>
                <input type="range" min={9} max={24} step={0.5} value={loanRate} onChange={(e) => setLoanRate(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Tenure</span>
                  <span className="font-mono tabular-nums">{loanMonths} months</span>
                </div>
                <input type="range" min={6} max={60} step={6} value={loanMonths} onChange={(e) => setLoanMonths(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 p-3">
                  <div className="text-[10px] text-slate-500">Monthly EMI</div>
                  <div className="font-mono font-extrabold text-sm text-[#002E6E] dark:text-[#5ED4FF] tabular-nums">₹{emiData.emi.toLocaleString('en-IN')}</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] p-3">
                  <div className="text-[10px] text-slate-500">Interest</div>
                  <div className="font-mono font-bold text-sm text-slate-800 dark:text-slate-200 tabular-nums">₹{emiData.interest.toLocaleString('en-IN')}</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] p-3">
                  <div className="text-[10px] text-slate-500">Total Payable</div>
                  <div className="font-mono font-bold text-sm text-slate-800 dark:text-slate-200 tabular-nums">₹{emiData.total.toLocaleString('en-IN')}</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                Exact reducing-balance EMI math. No credit bureau pull performed.
              </p>
            </div>
          )}

          {/* SIP 21 / STOCKS */}
          {(kind === 'sip-21' || kind === 'stocks') && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Daily SIP Contribution</span>
                  <span className="font-mono tabular-nums text-[#002E6E] dark:text-[#5ED4FF]">₹{dailyAmt}/day (₹{sipData.monthly}/mo)</span>
                </div>
                <input type="range" min={21} max={500} step={1} value={dailyAmt} onChange={(e) => setDailyAmt(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Investment Horizon</span>
                  <span className="font-mono tabular-nums">{years} years</span>
                </div>
                <input type="range" min={1} max={15} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] p-3.5">
                  <div className="text-[11px] text-slate-500">Total Invested</div>
                  <div className="font-mono font-extrabold text-lg tabular-nums">₹{sipData.invested.toLocaleString('en-IN')}</div>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 p-3.5">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">Illustrative Value (11%)</div>
                  <div className="font-mono font-extrabold text-lg text-emerald-900 dark:text-emerald-100 tabular-nums">
                    ₹{sipData.estimated.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                Illustrative compounding only. Mutual funds & equities are subject to market risk.
              </p>
              <button
                type="button"
                onClick={() => handlePracticeAction(dailyAmt, 'Daily SIP Starter (Practice)', 'sipmutual@pthdfc', 'SIP Savings')}
                className="w-full py-3 rounded-xl bg-[#002E6E] text-white font-bold text-sm cursor-pointer"
              >
                Practice Start ₹{dailyAmt}/day SIP
              </button>
            </div>
          )}

          {/* CAR / BIKE INSURANCE */}
          {(kind === 'car-insurance' || kind === 'bike-insurance') && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Insured Declared Value (IDV)</span>
                  <span className="font-mono tabular-nums">₹{vehicleValue.toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  min={kind === 'bike-insurance' ? 25000 : 150000}
                  max={kind === 'bike-insurance' ? 250000 : 2000000}
                  step={kind === 'bike-insurance' ? 5000 : 25000}
                  value={vehicleValue}
                  onChange={(e) => setVehicleValue(Number(e.target.value))}
                  className="w-full accent-[#002E6E]"
                />
              </div>
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C] text-xs font-semibold cursor-pointer">
                <span>Include Zero-Depreciation Cover</span>
                <input type="checkbox" checked={zeroDep} onChange={(e) => setZeroDep(e.target.checked)} className="accent-[#002E6E] w-4 h-4" />
              </label>
              <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/60 p-4 space-y-1.5 text-xs">
                <div className="flex justify-between"><span>Third-Party Liability</span><span className="font-mono tabular-nums">₹{insuranceEst.thirdParty.toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between"><span>Own Damage Cover</span><span className="font-mono tabular-nums">₹{insuranceEst.ownDamage.toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between"><span>Zero-Dep Add-on</span><span className="font-mono tabular-nums">₹{insuranceEst.addOn.toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between pt-2 border-t border-sky-200 dark:border-sky-800 font-bold text-sm text-[#002E6E] dark:text-[#5ED4FF]">
                  <span>Estimated Annual Premium</span>
                  <span className="font-mono tabular-nums">₹{insuranceEst.total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}

          {/* POSTPAID / CREDIT CARD */}
          {(kind === 'postpaid' || kind === 'credit-card') && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Monthly Bill & UPI Spend</span>
                  <span className="font-mono tabular-nums">₹{monthlySpend.toLocaleString('en-IN')}/mo</span>
                </div>
                <input type="range" min={2000} max={100000} step={1000} value={monthlySpend} onChange={(e) => setMonthlySpend(Number(e.target.value))} className="w-full accent-[#002E6E]" />
              </div>
              <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-[#002E6E] dark:text-[#5ED4FF] font-bold text-sm">
                  <CreditCard className="w-4 h-4" />
                  <span>{kind === 'postpaid' ? 'Estimated Postpaid Limit' : 'Estimated Annual Rewards'}</span>
                </div>
                <div className="font-mono text-2xl font-extrabold text-[#002E6E] dark:text-white tabular-nums">
                  ₹{(kind === 'postpaid' ? Math.min(100000, Math.round(monthlySpend * 1.5)) : Math.round(monthlySpend * 12 * 0.02)).toLocaleString('en-IN')}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {kind === 'postpaid'
                    ? 'Illustrative limit (up to ₹1L). Zero late fee reminders built into Sahayak AI.'
                    : 'Estimated ~2% cashback value on eligible utility & travel spends.'}
                </p>
              </div>
            </div>
          )}

          {/* RECEIVE MONEY */}
          {kind === 'receive-money' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto w-44 h-44 rounded-2xl border-2 border-[#002E6E] dark:border-[#00B9F5] bg-slate-50 dark:bg-[#151C2C] flex flex-col items-center justify-center p-4">
                <div className="grid grid-cols-5 gap-1 w-24 h-24">
                  {[1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1].map((cell, i) => (
                    <div key={i} className={`rounded-[2px] ${cell ? 'bg-[#002E6E] dark:bg-white' : 'bg-transparent'}`} />
                  ))}
                </div>
                <p className="text-[10px] font-mono text-slate-500 mt-2">SANDBOX UPI QR</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] p-3 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[#002E6E] dark:text-[#5ED4FF] truncate">{userHandle}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(userHandle).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#002E6E] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Safety Rule: Never enter your UPI PIN to receive money.
              </p>
            </div>
          )}

          {/* SPLIT BILLS */}
          {kind === 'split-bills' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Total Bill (₹)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={splitTotal}
                    onChange={(e) => setSplitTotal(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] px-3 py-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">People</label>
                  <input
                    type="number"
                    min={2}
                    max={25}
                    value={splitCount}
                    onChange={(e) => setSplitCount(Math.max(2, Math.min(25, Number(e.target.value) || 2)))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] px-3 py-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
              {splitError && <p className="text-xs text-rose-600 font-medium">{splitError}</p>}
              <button
                type="button"
                onClick={handleSplitSubmit}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#002E6E] text-white text-sm font-bold cursor-pointer"
              >
                <Users className="w-4 h-4" />
                Split with Exact Paise Math
              </button>
              {splitResult && (
                <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                  <div className="font-bold text-[#002E6E] dark:text-white">Total: {splitResult.totalFormatted}</div>
                  {splitResult.shares.map((s) => (
                    <div key={s.participant} className="flex justify-between font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-300">{s.label}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{s.formatted}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* POCKET MONEY */}
          {kind === 'pocket-money' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>Weekly Allowance</span>
                  <span className="font-mono tabular-nums text-[#002E6E] dark:text-[#5ED4FF]">₹{oneTimeAmt}/week</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={2500}
                  step={50}
                  value={oneTimeAmt}
                  onChange={(e) => setOneTimeAmt(Number(e.target.value))}
                  className="w-full accent-[#002E6E]"
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Includes instant high-risk scam keyword blocking and spending guardrails for first-time young users.
              </p>
              <button
                type="button"
                onClick={() => handlePracticeAction(oneTimeAmt, 'Family Pocket Money', 'familypocket@ptaxis', 'Pocket Money')}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#002E6E] text-white font-bold text-sm cursor-pointer"
              >
                <span>Review Practice Allowance</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* CREDIT SCORE SIMULATOR */}
          {kind === 'credit-score' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-700 p-4 text-center space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  Simulated Score Range (300–900)
                </div>
                <div className="font-mono text-4xl font-extrabold text-[#002E6E] dark:text-white tabular-nums">
                  {creditScore.score}
                </div>
                <div className={`text-xs font-bold ${creditScore.band.color}`}>{creditScore.band.label}</div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${creditScore.band.bar}`}
                    style={{ width: `${creditScore.pct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>On-Time Bill Payments</span>
                    <span className="font-mono tabular-nums">{onTimePct}%</span>
                  </div>
                  <input type="range" min={50} max={100} value={onTimePct} onChange={(e) => setOnTimePct(Number(e.target.value))} className="w-full accent-[#002E6E]" />
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Credit Limit Utilization</span>
                    <span className="font-mono tabular-nums">{utilizationPct}%</span>
                  </div>
                  <input type="range" min={0} max={95} value={utilizationPct} onChange={(e) => setUtilizationPct(Number(e.target.value))} className="w-full accent-[#002E6E]" />
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Credit History Age</span>
                    <span className="font-mono tabular-nums">{creditAgeYears} yr(s)</span>
                  </div>
                  <input type="range" min={0} max={12} value={creditAgeYears} onChange={(e) => setCreditAgeYears(Number(e.target.value))} className="w-full accent-[#002E6E]" />
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Recent Hard Inquiries (6 mo)</span>
                    <span className="font-mono tabular-nums">{hardInquiries}</span>
                  </div>
                  <input type="range" min={0} max={6} value={hardInquiries} onChange={(e) => setHardInquiries(Number(e.target.value))} className="w-full accent-[#002E6E]" />
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Educational simulator only — no CIBIL/Experian bureau check performed. Tip: keep utilization under 30% and pay credit card bills before due date.
              </p>
            </div>
          )}

          {/* LIVE SPEND TRACKER (Strictly computed from real transactions) */}
          {kind === 'spend-tracker' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/50 p-3.5">
                  <div className="text-[11px] text-[#002E6E] dark:text-[#5ED4FF] font-semibold">Total Tracked Outflow</div>
                  <div className="font-mono text-xl font-extrabold text-[#002E6E] dark:text-white tabular-nums">
                    ₹{spendSummary.total.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Recorded Payments</div>
                  <div className="font-mono text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {spendSummary.count}
                  </div>
                </div>
              </div>

              {spendSummary.categories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-1.5">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">No tracked spends yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Complete a practice QR scan, bill review, or voice payment to see your real category breakdown here. Zero demo numbers are injected.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {spendSummary.categories.map((cat) => (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-800 dark:text-slate-200">{cat.name}</span>
                        <span className="font-mono tabular-nums text-[#002E6E] dark:text-[#5ED4FF]">
                          ₹{cat.amount.toLocaleString('en-IN')} ({cat.share}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-[#0072CE] dark:bg-[#00B9F5]" style={{ width: `${Math.max(4, cat.share)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DEALS & OFFERS MARKETPLACE */}
          {kind === 'deals-hub' && (
            <div className="space-y-4">
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {(['All', 'Flights', 'Bills', 'Food', 'Shopping'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDealCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer border ${
                      dealCategory === cat
                        ? 'bg-[#002E6E] text-white border-[#002E6E]'
                        : 'bg-slate-50 dark:bg-[#151C2C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    title: 'Domestic Flight Fare Check',
                    cat: 'Flights' as const,
                    code: 'FLYCHECK',
                    desc: 'Compare official airlines on Paytm Travel, Google Flights & Skyscanner before paying.',
                    portalUrl: 'https://tickets.paytm.com/flights/',
                    portalLabel: 'Paytm Flights',
                  },
                  {
                    title: 'Electricity & Utility Bill Offer',
                    cat: 'Bills' as const,
                    code: 'ELECBILL150',
                    desc: 'Check eligible electricity bill rewards directly inside your biller app — zero PIN needed to claim.',
                    portalUrl: 'https://paytm.com/electricity-bill-payment',
                    portalLabel: 'Paytm Bills',
                  },
                  {
                    title: 'Swiggy / Zomato Order Guard',
                    cat: 'Food' as const,
                    code: 'SAFEFOOD',
                    desc: 'Order only from official food delivery apps; ignore WhatsApp coupon PDF links.',
                    portalUrl: 'https://www.swiggy.com/',
                    portalLabel: 'Swiggy Official',
                  },
                  {
                    title: 'Online Shopping Official Deals',
                    cat: 'Shopping' as const,
                    code: 'SHOPSAFE',
                    desc: 'Verify HTTPS domain lock icon before entering card or UPI details on retail checkouts.',
                    portalUrl: 'https://www.amazon.in/',
                    portalLabel: 'Amazon India',
                  },
                  {
                    title: 'Train & Bus Official Ticket Portal',
                    cat: 'Flights' as const,
                    code: 'RAILFIRST',
                    desc: 'Book confirmed rail/bus tickets on IRCTC & redBus to avoid fake agent surcharges.',
                    portalUrl: 'https://www.irctc.co.in/',
                    portalLabel: 'IRCTC Official',
                  },
                ]
                  .filter((d) => dealCategory === 'All' || d.cat === dealCategory)
                  .map((deal) => (
                    <div
                      key={deal.code}
                      className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-[#002E6E] dark:text-[#5ED4FF] mb-1">
                            <Tag className="w-2.5 h-2.5" />
                            {deal.cat}
                          </span>
                          <div className="text-xs font-extrabold text-[#002E6E] dark:text-white">{deal.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(deal.code).catch(() => {});
                            setCopiedPromo(deal.code);
                            setTimeout(() => setCopiedPromo(null), 1600);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-slate-700 text-[10.5px] font-mono font-bold text-[#002E6E] dark:text-[#5ED4FF] cursor-pointer shrink-0"
                        >
                          {copiedPromo === deal.code ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedPromo === deal.code ? 'Copied' : deal.code}
                        </button>
                      </div>
                      <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">{deal.desc}</p>
                      <a
                        href={deal.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0072CE] dark:text-[#5ED4FF] hover:underline"
                      >
                        Open {deal.portalLabel}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
              </div>
              <p className="text-[10.5px] text-slate-500 text-center">
                Indicative promo reminders — confirm final discount eligibility on the official merchant portal.
              </p>
            </div>
          )}

          {/* GIFT VOUCHERS CATALOG */}
          {kind === 'gift-vouchers' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { name: 'Amazon Pay', upi: 'amazonpay@pthdfc', accent: 'from-amber-400 to-orange-500', tag: 'Shopping' },
                  { name: 'Flipkart', upi: 'flipkart@ptsbi', accent: 'from-sky-500 to-blue-700', tag: 'E-Commerce' },
                  { name: 'Swiggy', upi: 'swiggy@ptaxis', accent: 'from-orange-500 to-red-500', tag: 'Food' },
                  { name: 'Zomato', upi: 'zomato@ptyes', accent: 'from-rose-500 to-rose-700', tag: 'Dining' },
                  { name: 'Myntra', upi: 'myntra@pthdfc', accent: 'from-pink-500 to-fuchsia-600', tag: 'Fashion' },
                  { name: 'BookMyShow', upi: 'bookmyshow@ptsbi', accent: 'from-red-600 to-rose-700', tag: 'Movies' },
                ].map((brand) => {
                  const active = selectedVoucherBrand === brand.name;
                  return (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() => setSelectedVoucherBrand(brand.name)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'border-[#002E6E] dark:border-[#00B9F5] bg-sky-50/70 dark:bg-sky-950/35 ring-1 ring-[#002E6E]/30'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#151C2C]'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${brand.accent} text-white flex items-center justify-center mb-2`}>
                        <Gift className="w-4 h-4" />
                      </div>
                      <div className="text-xs font-extrabold text-[#0F172A] dark:text-white">{brand.name}</div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{brand.tag}</div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Select Voucher Amount</div>
                <div className="grid grid-cols-4 gap-2">
                  {[250, 500, 1000, 2000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setVoucherAmount(amt)}
                      className={`py-2 rounded-xl text-xs font-mono font-bold border cursor-pointer ${
                        voucherAmount === amt
                          ? 'bg-[#002E6E] text-white border-[#002E6E]'
                          : 'bg-slate-50 dark:bg-[#151C2C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const brandMap: Record<string, string> = {
                    'Amazon Pay': 'amazonpay@pthdfc',
                    Flipkart: 'flipkart@ptsbi',
                    Swiggy: 'swiggy@ptaxis',
                    Zomato: 'zomato@ptyes',
                    Myntra: 'myntra@pthdfc',
                    BookMyShow: 'bookmyshow@ptsbi',
                  };
                  handlePracticeAction(
                    voucherAmount,
                    `${selectedVoucherBrand} Gift Voucher`,
                    brandMap[selectedVoucherBrand] || 'voucher@ptsbi',
                    'Gift Vouchers'
                  );
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white font-bold text-sm cursor-pointer"
              >
                <Gift className="w-4 h-4 text-amber-300" />
                Review {selectedVoucherBrand} ₹{voucherAmount} (Practice)
              </button>
              <p className="text-[10.5px] text-slate-500 text-center">
                Practice checkout review only — no real gift card code is purchased or debited.
              </p>
            </div>
          )}

          {/* CASHBACK & SCRATCH OFFERS */}
          {kind === 'cashback-offers' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 p-3.5">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">Practice Cashback Points</div>
                  <div className="font-mono text-xl font-extrabold text-emerald-900 dark:text-emerald-100 tabular-nums">
                    {transactions.length * 15} pts
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/50 p-3.5">
                  <div className="text-[11px] text-[#002E6E] dark:text-[#5ED4FF] font-semibold">Verified Activity Count</div>
                  <div className="font-mono text-xl font-extrabold text-[#002E6E] dark:text-white tabular-nums">
                    {transactions.length}
                  </div>
                </div>
              </div>

              {/* Interactive Scratch-to-Reveal Card */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                {cardScratched ? (
                  <div className="bg-gradient-to-br from-emerald-50 to-sky-50 dark:from-emerald-950/40 dark:to-sky-950/40 p-5 text-center space-y-2">
                    <Sparkles className="w-7 h-7 text-amber-500 mx-auto" />
                    <div className="text-xs font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                      Revealed Safety Tip Card
                    </div>
                    <div className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white">
                      Better Safety, Zero Scam Loss!
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Remember: genuine cashback NEVER asks for your UPI PIN or a collect request approval.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCardScratched(true)}
                    className="w-full bg-gradient-to-br from-[#002E6E] via-[#0052B4] to-[#00B9F5] p-7 text-center text-white space-y-2 cursor-pointer hover:brightness-105 transition"
                  >
                    <TicketPercent className="w-8 h-8 text-amber-300 mx-auto" />
                    <div className="font-display text-base font-extrabold">Tap to Reveal Practice Scratch Card</div>
                    <div className="text-xs text-sky-100">Earn habit points strictly from real app usage</div>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Calculated strictly from your recorded transactions ({transactions.length}). No real cash is credited.
              </p>
            </div>
          )}

          {/* STANDALONE VOUCHER & OFFER SAFETY GUIDE */}
          {kind === 'safety-guide' && (
            <div className="space-y-3">
              {[
                {
                  title: 'No PIN to Receive Cashback',
                  tag: 'Rule #1',
                  desc: 'Legitimate bill cashback arrives directly inside your app wallet/bank — NEVER enter your UPI PIN or approve a collect request to claim a reward.',
                },
                {
                  title: 'Gift Voucher Scam Guard',
                  tag: 'High Risk',
                  desc: 'Never buy Amazon/Flipkart/Google Play gift vouchers for strangers offering part-time jobs, lottery prizes, or bank KYC fixes.',
                },
                {
                  title: 'Spot Fake WhatsApp / SMS Links',
                  tag: 'Verify URL',
                  desc: 'Check for lookalike domains (e.g. paytm-kyc.xyz, sbi-reward.info). Always open official apps directly instead of tapping shortened links.',
                },
                {
                  title: 'Screen-Share & OTP Block',
                  tag: 'Zero Trust',
                  desc: 'Uninstall AnyDesk, TeamViewer, or QuickSupport if a caller asks while "helping" with a refund or coupon claim. Report fraud immediately on 1930.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-800/40 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#002E6E] dark:text-white inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      {item.title}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                      {item.tag}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
