import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, Volume2, X } from 'lucide-react';
import type { PendingPayment } from '../types';
import { speakMultilingual } from '../utils/sound';

interface TrustedSummaryModalProps {
  payment: PendingPayment;
  onConfirmProceedToPin: (payment: PendingPayment) => void;
  onCancel: () => void;
}

export function TrustedSummaryModal({
  payment,
  onConfirmProceedToPin,
  onCancel,
}: TrustedSummaryModalProps) {
  const [confirming, setConfirming] = useState(false);
  const [riskAck, setRiskAck] = useState(payment.risk.level === 'LOW');

  const handleConfirm = () => {
    if (confirming) return;
    if (payment.risk.level === 'HIGH' && !riskAck) return;
    setConfirming(true);
    onConfirmProceedToPin(payment);
  };

  const handleReadAloud = () => {
    const text =
      payment.ttsText ||
      `Paying ${payment.amount} rupees to ${payment.bankVerifiedName}. Risk level is ${payment.risk.level}. Fee is ${payment.fee.fee} rupees.`;
    speakMultilingual(text, payment.ttsLocale || 'en-IN');
  };

  const riskColor =
    payment.risk.level === 'HIGH'
      ? 'text-red-700 bg-red-50 border-red-200'
      : payment.risk.level === 'MEDIUM'
      ? 'text-amber-800 bg-amber-50 border-amber-200'
      : 'text-emerald-800 bg-emerald-50 border-emerald-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trusted-summary-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">Trusted Payment Summary</p>
            <h2 id="trusted-summary-title" className="text-lg font-bold text-[#002970] mt-0.5">
              Verify Details Before PIN
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel payment"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Amount & Recipient */}
          <div className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200/80 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{payment.payeeName}</p>
              <p className="text-xs font-medium text-[#002970] mt-0.5">
                Bank-verified: {payment.bankVerifiedName}
              </p>
              <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">{payment.upiId}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-[#002970] font-mono tabular-nums">
                ₹{payment.amount.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-slate-500">{payment.channel}</p>
            </div>
          </div>

          {/* Deterministic Risk Assessment */}
          <div className={`p-4 rounded-xl border ${riskColor}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                {payment.risk.level === 'HIGH' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                ) : payment.risk.level === 'MEDIUM' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>Risk Level: {payment.risk.level}</span>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums">
                Score {payment.risk.score}/100
              </span>
            </div>
            <p className="text-xs mt-1.5 leading-relaxed">{payment.risk.explanation}</p>
            <p className="text-[11px] font-mono mt-2 opacity-80">
              Signals: {payment.risk.reasonCodes.join(' · ')}
            </p>
          </div>

          {/* Deterministic MDR Fee Breakdown */}
          <div className="border-t border-b border-slate-100 py-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Payment Amount</span>
              <span className="font-mono tabular-nums">₹{payment.amount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Platform / MDR Fee</span>
              <span className="font-mono tabular-nums">₹{payment.fee.fee.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between font-bold text-[#002970] pt-1">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">₹{payment.fee.totalPayable.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-xs text-slate-500 pt-1">{payment.fee.reason}</p>
          </div>

          {/* Match Explanation + Explicit TTS Trigger */}
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs text-slate-600 leading-relaxed">{payment.matchExplanation}</p>
            <button
              type="button"
              onClick={handleReadAloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#002970] bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Read</span>
            </button>
          </div>

          {payment.risk.level === 'HIGH' && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50/70 border border-red-200 cursor-pointer">
              <input
                type="checkbox"
                checked={riskAck}
                onChange={(e) => setRiskAck(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-red-600"
              />
              <span className="text-xs text-red-900">
                I personally verified this recipient and understand no remote-access app or UPI PIN is needed to receive money.
              </span>
            </label>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={confirming || (payment.risk.level === 'HIGH' && !riskAck)}
            onClick={handleConfirm}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#002970] hover:bg-[#001D52] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer min-h-[44px]"
          >
            <Lock className="w-4 h-4" />
            <span>{confirming ? 'Opening Secure PIN...' : 'Confirm & Enter PIN'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
