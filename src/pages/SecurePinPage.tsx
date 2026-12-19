// STRICT AIR-GAP MODULE:
// - Zero imports of useVoicePayment, api.ts, or @google/genai.
// - Never logs PIN values anywhere.
// - Unconditionally cancels TTS, SpeechRecognition, and all active camera/mic tracks on mount.

import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Delete, Lock, ShieldCheck } from 'lucide-react';
import { stopAllActiveMediaStreams } from '../utils/mediaRegistry';
import type { PendingPayment, TransactionRecord } from '../types';

interface SecurePinPageProps {
  payment: PendingPayment | null;
  onAuthorizeWithoutPinExposure: (payment: PendingPayment) => Promise<TransactionRecord>;
  onDone: () => void;
  onCancel: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function SecurePinPage({
  payment,
  onAuthorizeWithoutPinExposure,
  onDone,
  onCancel,
}: SecurePinPageProps) {
  const [pinLength, setPinLength] = useState<4 | 6>(4);
  const [pinBuffer, setPinBuffer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TransactionRecord | null>(null);

  // Immediately sever mic, camera, and TTS on entry
  useEffect(() => {
    stopAllActiveMediaStreams();
    return () => {
      stopAllActiveMediaStreams();
    };
  }, []);

  if (!payment) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center text-[#002970]">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#002970]">No Pending Payment</h1>
        <p className="text-sm text-slate-600">Select a recipient or bill first to enter the air-gapped PIN pad.</p>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 rounded-xl bg-[#002970] text-white text-sm font-semibold cursor-pointer"
        >
          Return Home
        </button>
      </div>
    );
  }

  const handleDigit = (digit: string) => {
    if (submitting || pinBuffer.length >= pinLength) return;
    setError(null);
    setPinBuffer((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (submitting) return;
    setPinBuffer((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (pinBuffer.length !== pinLength) {
      setError(`Enter your ${pinLength}-digit UPI PIN.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    // Wipe local PIN buffer immediately before invoking parent callback — PIN NEVER leaves this component
    setPinBuffer('');

    try {
      const tx = await onAuthorizeWithoutPinExposure(payment);
      setReceipt(tx);
    } catch {
      setError('Payment could not be completed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-700">Payment Successful</p>
            <h1 className="text-3xl font-extrabold font-mono text-[#002970] tabular-nums mt-1">
              ₹{receipt.totalDebited.toLocaleString('en-IN')}
            </h1>
            <p className="text-sm font-semibold text-slate-900 mt-1">{receipt.payeeName}</p>
            <p className="text-xs text-slate-500 mt-0.5">{receipt.bankVerifiedName}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200/80 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">UTR / RRN</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">{receipt.utr}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">UPI ID</span>
              <span className="font-mono text-slate-800">{receipt.upiId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">MDR Fee</span>
              <span className="font-mono text-slate-800 tabular-nums">₹{receipt.fee.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Risk Check</span>
              <span className="font-semibold text-slate-800">
                {receipt.riskLevel} ({receipt.riskScore}/100)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onDone}
            className="w-full py-3 rounded-xl bg-[#002970] hover:bg-[#001D52] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
          >
            Done · Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6 sm:py-10">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#002970] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Cancel Payment</span>
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Air-Gap Security Header */}
        <div className="bg-[#002970] text-white p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-sky-200">Air-Gapped Security Zone</p>
            <h1 className="text-lg font-bold mt-0.5">Enter UPI PIN</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-xs font-semibold whitespace-nowrap shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            AI Isolated
          </span>
        </div>

        {/* Summary Strip */}
        <div className="px-5 py-3.5 bg-[#F5F7FA] border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Paying to</p>
            <p className="text-sm font-bold text-slate-900 truncate">{payment.bankVerifiedName}</p>
          </div>
          <p className="text-lg font-extrabold font-mono text-[#002970] tabular-nums shrink-0">
            ₹{payment.fee.totalPayable.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-center text-slate-600">
            Microphone, camera, and voice synthesis were stopped automatically. PIN is never shared with AI services or logs.
          </p>

          {/* 4 / 6 digit selector */}
          <div className="flex justify-center">
            <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setPinLength(4);
                  setPinBuffer('');
                }}
                className={`px-3 py-1 rounded-md cursor-pointer ${pinLength === 4 ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-600'}`}
              >
                4-Digit
              </button>
              <button
                type="button"
                onClick={() => {
                  setPinLength(6);
                  setPinBuffer('');
                }}
                className={`px-3 py-1 rounded-md cursor-pointer ${pinLength === 6 ? 'bg-white text-[#002970] shadow-sm' : 'text-slate-600'}`}
              >
                6-Digit
              </button>
            </div>
          </div>

          {/* Masked PIN Dots */}
          <div className="flex items-center justify-center gap-4 py-2" aria-label={`${pinBuffer.length} of ${pinLength} digits entered`}>
            {Array.from({ length: pinLength }).map((_, idx) => {
              const filled = idx < pinBuffer.length;
              return (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border-2 transition-colors ${
                    filled ? 'bg-[#002970] border-[#002970]' : 'bg-white border-slate-300'
                  }`}
                />
              );
            })}
          </div>

          {error && (
            <p role="alert" className="text-center text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-xl font-bold font-mono text-[#002970] transition-colors cursor-pointer"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace digit"
              className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-xl font-bold font-mono text-[#002970] transition-colors cursor-pointer"
            >
              0
            </button>

            <button
              type="button"
              disabled={submitting || pinBuffer.length !== pinLength}
              onClick={handleSubmit}
              className="h-14 rounded-xl bg-[#002970] hover:bg-[#001D52] disabled:bg-slate-300 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {submitting ? '...' : 'PAY'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
