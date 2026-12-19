import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Gift,
  MessageCircle,
  MessageSquare,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types';

interface ReferAndEarnModalProps {
  user: AuthUser | null;
  onClose: () => void;
}

export function ReferAndEarnModal({ user, onClose }: ReferAndEarnModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const appUrl = useMemo(() => {
    if (typeof window !== 'undefined') return window.location.origin;
    return 'https://paytm-sahayak-ai.vercel.app';
  }, []);

  const referralCode = useMemo(() => {
    const seed = (user?.id || user?.upiHandle || 'SAHAYAK').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return `PTM${seed.slice(0, 6).padEnd(6, 'X')}`;
  }, [user]);

  const inviteLink = `${appUrl}/?ref=${encodeURIComponent(referralCode)}`;
  const shareText = `Try Paytm Sahayak AI — Think Before You Pay!\nSmart Hindi/English Voice-to-Pay, Live QR Scam Guard, Gold/Silver spot tracker, Travel Sync & Air-Gapped PIN security.\n\nUse my invite code: ${referralCode}\nOpen App: ${inviteLink}`;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopiedCode(true);
    setStatusNote('Referral code copied.');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopiedLink(true);
    setStatusNote('Full app invite message & link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Paytm Sahayak AI — Think Before You Pay',
          text: `Smart Voice-to-Pay, QR Scam Guard & Air-Gapped UPI Security. Use invite code ${referralCode}!`,
          url: inviteLink,
        });
        setStatusNote('App invite shared successfully.');
        return;
      } catch {
        // cancelled or unsupported
      }
    }
    handleCopyLink();
  };

  const waHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const smsHref = `sms:?body=${encodeURIComponent(shareText)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refer-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-br from-[#002E6E] via-[#004A99] to-[#0072CE] p-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close refer and win"
            className="absolute top-3.5 right-3.5 p-2 rounded-lg text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center mb-3">
            <Gift className="w-6 h-6 text-amber-300" />
          </div>
          <h2 id="refer-modal-title" className="font-display text-xl font-extrabold">
            Refer &amp; Share Paytm Sahayak AI
          </h2>
          <p className="text-xs text-sky-100 mt-1">
            Invite friends &amp; family to experience safe Voice-to-Pay, live QR checks, and air-gapped PIN protection.
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Your Invite Code
              </div>
              <div className="font-mono text-lg font-extrabold tracking-wider text-[#002E6E] dark:text-[#5ED4FF]">
                {referralCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#002E6E] text-white text-xs font-bold cursor-pointer"
            >
              {copiedCode ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Copied' : 'Copy Code'}
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/70 dark:border-slate-800 p-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1">Full App Link</div>
            <div className="text-xs font-mono text-slate-800 dark:text-slate-200 break-all">{inviteLink}</div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              <MessageCircle className="w-4 h-4" />
              Share on WhatsApp
            </a>
            <a
              href={smsHref}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#0072CE] hover:bg-[#005BA8] text-white text-xs font-bold transition"
            >
              <MessageSquare className="w-4 h-4" />
              Share via SMS
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white text-xs font-bold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share App
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold cursor-pointer"
            >
              {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Link Copied' : 'Copy App Link'}
            </button>
          </div>

          {statusNote && (
            <p className="text-center text-xs font-semibold text-emerald-700 dark:text-emerald-400">{statusNote}</p>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="font-bold text-[#002E6E] dark:text-white">How Referral Safety Works</div>
            <ol className="list-decimal list-inside space-y-1 text-[11.5px]">
              <li>Share the official app link via WhatsApp, SMS, or system share.</li>
              <li>Your friend opens the link, watches the 3D tour, and signs up with OTP.</li>
              <li>Never share your UPI PIN, OTP, or bank password for any referral reward.</li>
            </ol>
            <p className="text-[11px] flex items-center gap-1.5 text-slate-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Honest note: practice prototype — no real cash bonus is credited.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
