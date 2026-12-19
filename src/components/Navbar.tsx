import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  Play,
  Search,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { RakshakLogo } from './RakshakLogo';
import { useTheme } from '../context/ThemeContext';
import { apiGetNotifications, apiMarkAllNotificationsRead } from '../utils/api';
import type { AppRoute, AuthUser, NotificationItem } from '../types';

interface NavbarProps {
  currentRoute: AppRoute;
  user: AuthUser | null;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  onOpenDrawer: () => void;
}

const DESKTOP_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: '/', label: 'Home' },
  { route: '/safety', label: 'Safety' },
  { route: '/travel', label: 'Travel' },
  { route: '/ask', label: 'Ask AI' },
  { route: '/pitch', label: 'Pitch' },
];

const SEARCH_INDEX: Array<{ title: string; subtitle: string; route: AppRoute; keywords: string }> = [
  { title: 'Scan any QR & Verify Bill', subtitle: 'Camera scanner with tamper & prompt-injection guard', route: '/scan', keywords: 'qr scan camera bill document receipt upi' },
  { title: 'Flights, Trains, Bus & Hotels', subtitle: 'Live web-grounded travel search', route: '/travel', keywords: 'flight bus train hotel travel ticket irctc indigo' },
  { title: 'Ask Sahayak AI', subtitle: 'Multilingual voice assistant (EN / HI / Hinglish)', route: '/ask', keywords: 'ai voice mic assistant scam question chat' },
  { title: 'Scam Message & Link Checker', subtitle: 'Detect KYC, OTP & refund phishing attempts', route: '/safety', keywords: 'scam sms link phishing otp kyc safety quiz' },
  { title: 'Balance & Passbook History', subtitle: 'Verified receipts, UTR & MDR fees', route: '/passbook', keywords: 'balance history passbook utr transaction' },
  { title: 'Merchant Hub & MDR Engine', subtitle: 'Deterministic fees, reminders & acceptance analytics', route: '/business', keywords: 'merchant business mdr shop analytics gst' },
  { title: 'Merchant AI Analyst', subtitle: 'Revenue projections & multilingual Q&A', route: '/business/analyst', keywords: 'analyst chart revenue forecast merchant' },
  { title: 'Dispute Evidence Pack', subtitle: 'Generate structured NPCI dispute dossiers', route: '/disputes', keywords: 'dispute refund chargeback complain npci' },
  { title: 'DPDP Privacy & Consent Ledger', subtitle: 'Control data sharing and erase sandbox state', route: '/privacy', keywords: 'privacy dpdp consent delete data' },
  { title: 'Safety Overview Dashboard', subtitle: 'Real checks completed & habit milestones', route: '/overview', keywords: 'overview score stats dashboard metrics' },
  { title: 'devSemble Hackathon Pitch', subtitle: '5-point proposal, size of prize & right to win', route: '/pitch', keywords: 'pitch hackathon devsemble prize team theme' },
  { title: '3D Digital City Auto Tour', subtitle: 'Interactive auto-replaying product walkthrough', route: '/intro', keywords: '3d tour intro demo walkthrough replay' },
  { title: 'Mobile Sign In & Register', subtitle: 'Firebase Google Auth & Mobile SMS OTP preview', route: '/auth', keywords: 'login sign in register otp mobile firebase' },
];

export function Navbar({ currentRoute, user, onNavigate, onLogout, onOpenDrawer }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    apiGetNotifications()
      .then(setNotifications)
      .catch(() => {});
  }, [user, currentRoute]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEARCH_INDEX.slice(0, 7);
    return SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [searchQuery]);

  const handleMarkRead = async () => {
    const updated = await apiMarkAllNotificationsRead().catch(() => notifications);
    setNotifications(updated);
  };

  const initials = (user?.name || 'PS')
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0b101d]/95 border-b border-slate-200/80 dark:border-slate-800/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Paytm-style Avatar / Drawer Trigger + Brand Title */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open profile, QR code and settings menu"
              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#002E6E] to-[#00B9F5] text-white font-display font-extrabold text-xs flex items-center justify-center shadow-sm hover:opacity-90 transition cursor-pointer shrink-0 ring-2 ring-sky-100 dark:ring-slate-800"
              title="Profile, QR & Settings"
            >
              {user ? initials : <Menu className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer focus:outline-none shrink-0 flex items-center"
              aria-label="Paytm Sahayak AI Home"
            >
              <RakshakLogo size={28} />
            </button>
          </div>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold" aria-label="Primary navigation">
            {DESKTOP_LINKS.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                    active
                      ? 'border-[#002E6E] dark:border-[#00B9F5] text-[#002E6E] dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-[#002E6E] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search, Bell, Theme, Primary Action */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search services and checks"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/intro')}
              aria-label="Replay 3D Auto Tour"
              title="3D Auto Tour"
              className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-lg text-[#002E6E] dark:text-[#5ED4FF] hover:bg-sky-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Play className="w-[17px] h-[17px]" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0b101d]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Alerts & Reminders</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkRead}
                        className="text-[11px] font-semibold text-[#0072CE] dark:text-[#5ED4FF] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                      No new alerts. You are caught up.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border text-xs ${
                            n.read
                              ? 'bg-slate-50 dark:bg-[#151C2C]/60 border-slate-200/60 dark:border-slate-800'
                              : 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60'
                          }`}
                        >
                          <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-1 pl-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  aria-label="Account privacy settings"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#002E6E]/10 dark:bg-[#00B9F5]/20 text-[#002E6E] dark:text-[#5ED4FF] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span className="max-w-[78px] truncate">{user.name.split(' ')[0]}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/auth')}
                className="px-3.5 py-2 rounded-lg bg-[#002E6E] hover:bg-[#001F4D] dark:bg-[#00B9F5] dark:hover:bg-[#38C9FA] text-white dark:text-[#001B3D] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Search Paytm Sahayak AI"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search flights, QR scan, bills, pitch, merchant..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                aria-label="Close search"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSearch.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">No matching service found.</p>
              ) : (
                filteredSearch.map((item) => (
                  <button
                    key={item.route + item.title}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      onNavigate(item.route);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-sky-50 dark:hover:bg-[#151C2C] transition cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#002E6E] dark:text-white">{item.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
