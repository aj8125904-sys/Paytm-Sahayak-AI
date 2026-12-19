import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Info, ShieldCheck, X } from 'lucide-react';
import { apiEvaluateRisk } from '../utils/api';
import type { PendingPayment } from '../types';

export interface ServiceModalConfig {
  id: string;
  title: string;
  subtitle: string;
  mode: 'payment' | 'info-only' | 'pnr';
  defaultPayee?: string;
  defaultBankName?: string;
  defaultUpi?: string;
  defaultAmount?: number;
  channel?: 'P2P' | 'P2M';
  category?: string;
  fieldLabel?: string;
  fieldPlaceholder?: string;
  noteDefault?: string;
  infoHighlights?: Array<{ label: string; value: string }>;
}

interface ServiceActionModalProps {
  config: ServiceModalConfig;
  onClose: () => void;
  onReadyForSummary: (payment: PendingPayment) => void;
}

export function ServiceActionModal({ config, onClose, onReadyForSummary }: ServiceActionModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [amount, setAmount] = useState(String(config.defaultAmount ?? 499));
  const [note, setNote] = useState(config.noteDefault ?? config.title);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pnrResult, setPnrResult] = useState<null | { pnr: string; train: string; route: string; status: string; coach: string }>(null);
  const [claimedDeal, setClaimedDeal] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (config.mode === 'pnr') {
      const cleaned = identifier.replace(/\D/g, '');
      if (cleaned.length !== 10) {
        setError('Enter a valid 10-digit IRCTC PNR number.');
        return;
      }
      setPnrResult({
        pnr: cleaned,
        train: '12952 Mumbai Tejas Rajdhani',
        route: 'NDLS → MMCT',
        status: 'CNF (Confirmed)',
        coach: 'B4 · Berth 32 (Side Lower)',
      });
      return;
    }

    if (config.mode === 'info-only') {
      setClaimedDeal(true);
      return;
    }

    const numericAmt = Number(amount);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0 || numericAmt > 500000) {
      setError('Enter a valid amount between ₹1 and ₹5,00,000.');
      return;
    }

    const payeeName = config.defaultPayee || (identifier.trim() ? identifier.trim() : config.title);
    const upiId = config.defaultUpi || 'merchant@pthdfc';
    const bankVerifiedName = config.defaultBankName || payeeName.toUpperCase();

    setLoading(true);
    try {
      const { risk, fee } = await apiEvaluateRisk({
        amount: numericAmt,
        upiId,
        payeeName,
        channel: config.channel || 'P2M',
        isNewPayee: Boolean(config.id === 'mobile-pay' && identifier.trim().length >= 10),
        note: `${note}${identifier ? ` (${identifier.trim()})` : ''}`,
      });

      onReadyForSummary({
        id: `pay-${Date.now()}`,
        payeeName,
        bankVerifiedName,
        upiId,
        amount: numericAmt,
        channel: config.channel || 'P2M',
        category: config.category || config.title,
        note: note || config.title,
        isNewPayee: config.id === 'mobile-pay',
        risk,
        fee,
        matchExplanation: `Matched ${config.title} verified biller handle (${upiId}). Deterministic risk and MDR checks completed.`,
        source: config.id.includes('travel') ? 'travel' : 'bill',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate payment risk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 id="service-modal-title" className="text-lg font-bold text-[#002E6E] dark:text-white">
              {config.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{config.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {config.mode === 'info-only' && (
            <div className="space-y-3">
              {config.infoHighlights && (
                <div className="grid grid-cols-2 gap-3">
                  {config.infoHighlights.map((item) => (
                    <div key={item.label} className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200/80">
                      <p className="text-xs text-slate-500">{item.label}</p>
                      <p className="text-base font-bold text-[#002970] font-mono tabular-nums mt-0.5">{item.value}</p>
                    </div>
                  ))}
                </div>
              )}
              {claimedDeal ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Action completed and saved to your demo account.</span>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2 text-xs text-[#002970]">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Powered strictly by partner UPI banks (@ptsbi, @pthdfc, @ptyes, @ptaxis) with direct bank-to-bank settlement.</span>
                </div>
              )}
            </div>
          )}

          {config.mode === 'pnr' && (
            <>
              <div>
                <label htmlFor="pnr-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  10-Digit IRCTC PNR Number
                </label>
                <input
                  id="pnr-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="e.g. 2418903456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
                />
              </div>
              {pnrResult && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1 text-xs text-emerald-900">
                  <p className="font-bold text-sm">{pnrResult.status} · {pnrResult.pnr}</p>
                  <p>{pnrResult.train}</p>
                  <p className="font-mono">{pnrResult.route} · {pnrResult.coach}</p>
                </div>
              )}
            </>
          )}

          {config.mode === 'payment' && (
            <>
              {config.fieldLabel && (
                <div>
                  <label htmlFor="service-identifier" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {config.fieldLabel}
                  </label>
                  <input
                    id="service-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={config.fieldPlaceholder || 'Enter details'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="service-amount" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Amount (INR)
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#00BAF2]">
                  <span className="px-3.5 py-2.5 bg-slate-50 border-r border-slate-200 font-mono text-sm font-semibold text-slate-700">₹</span>
                  <input
                    id="service-amount"
                    type="number"
                    min={1}
                    max={500000}
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono font-semibold focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="service-note" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Note (scanned for scam keywords)
                </label>
                <input
                  id="service-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Purpose of payment"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Next step runs deterministic risk scoring & MDR fee check before PIN.</span>
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Close
            </button>
            {config.mode === 'info-only' ? (
              !claimedDeal && (
                <button
                  type="submit"
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-[#002970] hover:bg-[#001D52] rounded-lg cursor-pointer"
                >
                  Apply / Claim
                </button>
              )
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#002970] hover:bg-[#001D52] disabled:bg-slate-300 rounded-lg cursor-pointer min-h-[42px]"
              >
                <span>{loading ? 'Checking Risk...' : config.mode === 'pnr' ? 'Check Status' : 'Proceed to Risk Check'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
