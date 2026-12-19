import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Compass,
  Contrast,
  Copy,
  Gift,
  HelpCircle,
  LogOut,
  MessageCircle,
  MessageSquare,
  Play,
  ReceiptText,
  Settings,
  Share2,
  ShieldCheck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { AppRoute, AuthUser } from '../types';

interface ProfileDrawerProps {
  open: boolean;
  user: AuthUser | null;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  onReplayShortTour: () => void;
  onOpenPocketMoney?: () => void;
  onOpenRefer?: () => void;
  onOpenFaqs?: () => void;
}

export function ProfileDrawer({
  open,
  user,
  onClose,
  onNavigate,
  onLogout,
  onReplayShortTour,
  onOpenPocketMoney,
  onOpenRefer,
  onOpenFaqs,
}: ProfileDrawerProps) {
  const { theme, toggleTheme } = useTheme();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [sharedNote, setSharedNote] = useState<string | null>(null);
  const [showShareOptions, setShowShareOptions] = useState(false);

  const displayName = user?.name || 'Guest Explorer';
  const upiHandle = user?.upiHandle || 'guest.sahayak@ptsbi';
  const subtitle = user?.maskedPhone || 'Tap Sign In to sync with Google Cloud';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  useEffect(() => {
    if (!open) return;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiHandle)}&pn=${encodeURIComponent(displayName)}&cu=INR`;
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 1,
      color: { dark: '#002E6E', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [open, upiHandle, displayName]);

  if (!open) return null;

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(upiHandle).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://paytm-sahayak-ai.vercel.app';
  const fullAppShareText = `Check out Paytm Sahayak AI — Think Before You Pay!\nVoice-to-Pay (Hindi/English), Live QR Scam Guard, Gold/Silver rates, Travel Sync & Air-Gapped PIN security.\nOpen App: ${appUrl}`;

  const handleShareApp = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Paytm Sahayak AI — Think Before You Pay',
          text: 'Smart Voice-to-Pay, Live QR Scam Guard & Air-Gapped UPI Security.',
          url: appUrl,
        });
        setSharedNote('Shared Paytm Sahayak AI app link!');
        setTimeout(() => setSharedNote(null), 2200);
        return;
      } catch {
        // user cancelled or browser blocked share sheet
      }
    }
    setShowShareOptions((v) => !v);
  };

  const go = (route: AppRoute) => {
    onClose();
    onNavigate(route);
  };

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Profile and Settings Menu">
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close profile menu"
        className="flex-1 bg-slate-950/55 backdrop-blur-xs cursor-pointer"
      />

      {/* Slide-in Paytm-style Drawer */}
      <aside className="order-first w-[88vw] max-w-[340px] h-full bg-[#F4F6F8] dark:bg-[#0B101D] shadow-2xl overflow-y-auto flex flex-col animate-in slide-in-from-left duration-200">
        {/* Top User Header + Scannable Real UPI QR */}
        <div className="bg-white dark:bg-[#101522] p-4 pb-5 border-b border-slate-200/80 dark:border-slate-800 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#002E6E] to-[#00B9F5] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
                {initials || 'PS'}
              </div>
              <div className="min-w-0">
                <div className="font-display font-extrabold text-base text-[#0F172A] dark:text-white truncate">
                  {displayName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Real Scannable UPI QR Card */}
          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-700/70 p-4 flex flex-col items-center text-center">
            <div className="w-40 h-40 rounded-xl bg-white p-2 shadow-sm flex items-center justify-center">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`UPI QR code for ${upiHandle}`} className="w-full h-full object-contain" />
              ) : (
                <div className="text-xs text-slate-400">Generating QR…</div>
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-mono font-bold text-[#002E6E] dark:text-[#5ED4FF]">
              <span className="truncate max-w-[200px]">{upiHandle}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Scannable standard UPI QR · Never enter PIN to receive money
            </p>
          </div>

          {/* Share App & Copy UPI ID Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleShareApp()}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#002E6E] dark:text-[#5ED4FF]" />
              Share App
            </button>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#002E6E] dark:text-[#5ED4FF]" />}
              {copied ? 'Copied ID' : 'Copy UPI ID'}
            </button>
          </div>
          {showShareOptions && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(fullAppShareText)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold"
              >
                <MessageCircle className="w-3 h-3" />
                WhatsApp
              </a>
              <a
                href={`sms:?body=${encodeURIComponent(fullAppShareText)}`}
                className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#0072CE] text-white text-[10.5px] font-bold"
              >
                <MessageSquare className="w-3 h-3" />
                SMS
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(appUrl).catch(() => {});
                  setSharedNote('Full app link copied!');
                  setShowShareOptions(false);
                  setTimeout(() => setSharedNote(null), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white text-[10.5px] font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                Copy Link
              </button>
            </div>
          )}
          {sharedNote && <p className="text-center text-[11px] font-semibold text-emerald-600">{sharedNote}</p>}
        </div>

        {/* Settings List matching Screenshot 7 verbatim rhythm */}
        <div className="p-3 space-y-3 flex-1">
          <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="px-4 pt-3.5 pb-1.5 font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
              Settings
            </div>

            {[
              {
                title: 'UPI & Payment Settings',
                subtitle: 'UPI PIN safety, Partner Banks & handles',
                Icon: Settings,
                onClick: () => go('/privacy'),
              },
              {
                title: 'Pocket Money',
                subtitle: 'Help your family pay, even without a bank account',
                badge: 'UPI Circle',
                Icon: Wallet,
                onClick: () => {
                  onClose();
                  if (onOpenPocketMoney) onOpenPocketMoney();
                  else onNavigate('/');
                },
              },
              {
                title: 'Automatic Payments',
                subtitle: 'Manage all your UPI AutoPay & Reminders',
                Icon: CalendarClock,
                onClick: () => go('/business'),
              },
              {
                title: 'Orders & Bookings',
                subtitle: 'Travel, Recharge & Bill Payments',
                Icon: ReceiptText,
                onClick: () => go('/passbook'),
              },
              {
                title: 'Profile',
                subtitle: 'Privacy, Notification & Language',
                Icon: User,
                onClick: () => go('/privacy'),
              },
              {
                title: 'Refer & Win',
                subtitle: 'Share Paytm Sahayak AI link & invite code',
                Icon: Gift,
                onClick: () => {
                  onClose();
                  if (onOpenRefer) onOpenRefer();
                  else void handleShareApp();
                },
              },
              {
                title: 'App Theme',
                subtitle: `Currently ${theme === 'dark' ? 'Dark' : 'Light'} mode — tap to toggle`,
                Icon: Contrast,
                onClick: toggleTheme,
              },
              {
                title: 'Help & Support',
                subtitle: 'Important FAQs, Rakshak AI & 1930 Helpline',
                Icon: HelpCircle,
                onClick: () => {
                  onClose();
                  if (onOpenFaqs) onOpenFaqs();
                  else go('/ask');
                },
              },
            ].map(({ title, subtitle: sub, badge, Icon, onClick }) => (
              <button
                key={title}
                type="button"
                onClick={onClick}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-[#151C2C] transition text-left border-t border-slate-100 dark:border-slate-800/80 first:border-t-0 cursor-pointer"
              >
                <Icon className="w-5 h-5 text-[#0F172A] dark:text-[#5ED4FF] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">{title}</span>
                    {badge && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-300 text-[#001B3D] text-[10px] font-extrabold leading-none shrink-0">
                        {badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">{sub}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>

          {/* Tour Controls */}
          <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayShortTour();
              }}
              className="w-full px-4 py-3 flex items-center gap-3 hover:bg-sky-50 dark:hover:bg-[#151C2C] text-left cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#0072CE] dark:text-[#5ED4FF] shrink-0" />
              <div className="flex-1">
                <div className="text-xs font-bold text-[#002E6E] dark:text-white">Start Quick App Tour</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">7-step interactive guide covering every tab</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => go('/intro')}
              className="w-full px-4 py-3 flex items-center gap-3 hover:bg-sky-50 dark:hover:bg-[#151C2C] text-left border-t border-slate-100 dark:border-slate-800 cursor-pointer"
            >
              <Play className="w-4 h-4 text-[#0072CE] dark:text-[#5ED4FF] shrink-0" />
              <div className="flex-1">
                <div className="text-xs font-bold text-[#002E6E] dark:text-white">Replay 3D Digital City Tour</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">4-scene cinematic walkthrough</div>
              </div>
            </button>
          </div>

          {/* Auth Footer Button */}
          {user ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go('/auth')}
              className="w-full py-3 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              Register / Sign In
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
