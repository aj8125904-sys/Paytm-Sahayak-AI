import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeIndianRupee,
  BarChart3,
  Bike,
  BookUser,
  Building2,
  Bus,
  Car,
  ChevronRight,
  Coins,
  CreditCard,
  Gift,
  HandCoins,
  HelpCircle,
  Landmark,
  Lightbulb,
  LineChart,
  Lock,
  MessageSquareWarning,
  Mic,
  MicOff,
  PiggyBank,
  Plane,
  Play,
  Presentation,
  QrCode,
  ReceiptText,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  TicketPercent,
  TrainFront,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import paytmBannerImg from '../assets/images/paytm_sahayak_banner_1797688262847.jpg';
import goldVaultImg from '../assets/images/digital_gold_vault_1797688261126.jpg';
import travelWingImg from '../assets/images/travel_india_banner_1797688273425.jpg';
import { useVoicePayment } from '../hooks/useVoicePayment';
import { ContactDisambiguator } from '../components/ContactDisambiguator';
import { ServiceActionModal, type ServiceModalConfig } from '../components/ServiceActionModal';
import { InteractiveCalculatorModal, type CalculatorKind } from '../components/InteractiveCalculatorModal';
import { ContactsPayModal } from '../components/ContactsPayModal';
import { AllBillsModal } from '../components/AllBillsModal';
import { apiGetMetalRates, type LiveMetalRates } from '../utils/api';
import type { AppRoute, AuthUser, Contact, PendingPayment, TransactionRecord } from '../types';

interface HomePageProps {
  user: AuthUser | null;
  transactions: TransactionRecord[];
  onNavigate: (route: AppRoute) => void;
  onStartConfirmation: (payment: PendingPayment) => void;
  externalCalcKind?: CalculatorKind | null;
  onClearExternalCalc?: () => void;
  onOpenFaqs?: () => void;
}

export function HomePage({
  user,
  transactions,
  onNavigate,
  onStartConfirmation,
  externalCalcKind = null,
  onClearExternalCalc,
  onOpenFaqs,
}: HomePageProps) {
  const voice = useVoicePayment();
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN'>('hi-IN');
  const [contactsOpen, setContactsOpen] = useState(false);
  const [allBillsOpen, setAllBillsOpen] = useState(false);
  const [serviceModal, setServiceModal] = useState<ServiceModalConfig | null>(null);
  const [calcModal, setCalcModal] = useState<CalculatorKind | null>(null);
  const [disambigMatches, setDisambigMatches] = useState<Contact[] | null>(null);
  const [pendingVoiceAmount, setPendingVoiceAmount] = useState<number>(500);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [metalRates, setMetalRates] = useState<LiveMetalRates | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);

  const loadRates = useCallback(async (force = false) => {
    setRatesLoading(true);
    try {
      const data = await apiGetMetalRates(force);
      setMetalRates(data);
    } catch {
      // keep previous state if offline
    } finally {
      setRatesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates(false);
  }, [loadRates]);

  useEffect(() => {
    if (externalCalcKind) {
      setCalcModal(externalCalcKind);
      onClearExternalCalc?.();
    }
  }, [externalCalcKind, onClearExternalCalc]);

  const trackedSpendTotal = useMemo(
    () =>
      transactions
        .filter((t) => t.direction !== 'CREDIT')
        .reduce((sum, t) => sum + (t.totalDebited || t.amount), 0),
    [transactions]
  );

  const handleVoiceSubmit = async (utterance?: string) => {
    const q = (utterance ?? voiceInput).trim();
    if (!q) return;
    setVoiceFeedback(null);

    // Quick route detection for natural commands
    const low = q.toLowerCase();
    if (/(flight|train|bus|hotel|ticket|jaipur|mumbai|delhi)/.test(low)) {
      onNavigate('/travel');
      return;
    }
    if (/(scam|fraud|kyc|link|otp|phish)/.test(low)) {
      onNavigate('/safety');
      return;
    }

    const res = await voice.submitCommand(q);
    if (!res) return;

    if (res.blocked) {
      setVoiceFeedback(res.replyText);
      return;
    }

    if (res.needsDisambiguation && res.matches.length > 1) {
      setPendingVoiceAmount(res.amount ?? 500);
      setDisambigMatches(res.matches);
      setVoiceFeedback(res.replyText);
      return;
    }

    if (res.selectedContact && res.amount && res.risk && res.fee) {
      onStartConfirmation({
        id: res.intentId,
        payeeName: res.selectedContact.displayName,
        bankVerifiedName: res.selectedContact.bankVerifiedName,
        upiId: res.selectedContact.upiId,
        amount: res.amount,
        channel: res.selectedContact.category,
        category: 'Voice Pay',
        note: q,
        isNewPayee: !res.selectedContact.isTrusted,
        risk: res.risk,
        fee: res.fee,
        matchExplanation: res.replyText,
        ttsText: res.replyText,
        ttsLocale: res.locale,
        source: 'voice',
      });
      setVoiceInput('');
      return;
    }

    setVoiceFeedback(res.replyText);
  };

  const handlePickContact = (contact: Contact) => {
    setDisambigMatches(null);
    onStartConfirmation({
      id: `disambig-${Date.now()}`,
      payeeName: contact.displayName,
      bankVerifiedName: contact.bankVerifiedName,
      upiId: contact.upiId,
      amount: pendingVoiceAmount,
      channel: contact.category,
      category: 'Voice Pay',
      note: 'Disambiguated contact payment',
      isNewPayee: !contact.isTrusted,
      risk: {
        score: contact.isTrusted ? 10 : 42,
        level: contact.isTrusted ? 'LOW' : 'MEDIUM',
        reasonCodes: contact.isTrusted ? ['TRUSTED_CONTACT'] : ['UNVERIFIED_RECIPIENT'],
        explanation: contact.isTrusted
          ? 'Verified partner contact selected from disambiguator.'
          : 'Double-check bank-verified name before entering PIN.',
        requiresExtraConfirm: !contact.isTrusted,
      },
      fee: {
        amount: pendingVoiceAmount,
        channel: contact.category,
        fee: 0,
        totalPayable: pendingVoiceAmount,
        ratePercent: 0,
        capped: false,
        frameworkLive: false,
        reason: 'P2P / low-value UPI transfer carries ₹0 MDR fee.',
      },
      matchExplanation: `Selected ${contact.displayName} (${contact.upiId}) manually after multi-match check.`,
      source: 'voice',
    });
  };

  const openBill = (id: string, title: string, fieldLabel: string, placeholder: string, defaultAmount: number, defaultUpi: string) => {
    setServiceModal({
      id,
      title,
      subtitle: 'Sandbox bill review — deterministic risk & fee checks before PIN.',
      mode: 'payment',
      defaultAmount,
      defaultUpi,
      defaultPayee: title,
      channel: 'P2M',
      category: 'Recharge & Bills',
      fieldLabel,
      fieldPlaceholder: placeholder,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-28 space-y-4 sm:space-y-5">
      {/* Row 1: Hero Promo Banner (Matching Paytm super-app banner slot) */}
      <section className="relative rounded-2xl overflow-hidden bg-[#002E6E] shadow-sm min-h-[146px] sm:min-h-[188px] flex items-end">
        <img
          src={paytmBannerImg}
          alt="Paytm Sahayak AI shield protecting QR payments"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#001A40]/94 via-[#002E6E]/82 to-[#002E6E]/55 sm:via-[#002E6E]/72 sm:to-[#002E6E]/28" />
        <div className="relative z-10 p-4 sm:p-7 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="max-w-xl text-white">
            <p className="text-[11px] font-semibold text-[#5ED4FF] tracking-wide">
              {user ? `Signed in · ${user.maskedPhone}` : 'Think Before You Pay · Smart UPI Companion'}
            </p>
            <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight leading-tight mt-0.5 text-balance">
              Think Before You Pay.
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/90 mt-1 max-w-md">
              Scan any QR, speak in Hindi or English, check live travel, and manage savings — with air-gapped PIN security.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/intro')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] text-[#001B3D] font-bold px-3.5 py-2 text-xs transition cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              3D Auto Tour
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/pitch')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-3.5 py-2 text-xs transition cursor-pointer whitespace-nowrap"
            >
              <Presentation className="w-3.5 h-3.5" />
              Hackathon Pitch
            </button>
          </div>
        </div>
      </section>

      {/* Embedded Sahayak AI Voice-to-Pay Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-sm space-y-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleVoiceSubmit();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() =>
              voice.startListening(voiceLang, {
                autoSubmit: false,
                onTranscript: (text) => {
                  setVoiceInput(text);
                },
              })
            }
            aria-label={voice.isListening ? 'Stop listening' : 'Speak payment or question'}
            className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition cursor-pointer shrink-0 ${
              voice.isListening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-[#002E6E] hover:bg-[#001F4D] text-white'
            }`}
          >
            {voice.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setVoiceLang((prev) => (prev === 'hi-IN' ? 'en-IN' : 'hi-IN'))}
            aria-label="Toggle voice language between Hindi and English"
            title="Switch speech language"
            className="min-h-[44px] px-2.5 rounded-xl bg-slate-100 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 text-[11px] font-mono font-bold text-[#002E6E] dark:text-[#5ED4FF] shrink-0 cursor-pointer"
          >
            {voiceLang === 'hi-IN' ? 'HI' : 'EN'}
          </button>
          <input
            ref={voice.inputRef}
            type="text"
            value={voiceInput}
            onChange={(e) => {
              setVoiceInput(e.target.value);
              voice.setQuery(e.target.value);
            }}
            placeholder='Speak or type: "Ramu ko 500 bhejo" or "Priya ko 250 bhejo"'
            className="flex-1 min-w-0 bg-slate-50 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
          />
          <button
            type="submit"
            disabled={voice.isLoading || !voiceInput.trim()}
            aria-label="Send voice command"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] disabled:opacity-45 text-[#001B3D] flex items-center justify-center cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            'Ramu ko 500 bhejo',
            'Priya ko 250 bhejo',
            'Flight Delhi to Mumbai',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setVoiceInput(sample);
                voice.setQuery(sample);
                void handleVoiceSubmit(sample);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#151C2C] hover:bg-sky-50 dark:hover:bg-sky-950/40 border border-slate-200/80 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
        {(voiceFeedback || voice.notice) && (
          <p className="text-xs text-[#002E6E] dark:text-[#5ED4FF] bg-sky-50 dark:bg-sky-950/40 rounded-lg px-3 py-2 flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{voiceFeedback || voice.notice}</span>
          </p>
        )}
        {voice.error && <p className="text-xs text-rose-600 font-medium px-1">{voice.error}</p>}
      </section>

      {/* Main Responsive 2-Column Super-App Grid on Desktop, Faithful Single-Column Rhythm on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* LEFT COLUMN (Primary Paytm Flows) */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. UPI Money Transfer (Exact Paytm 4-column circular deep-navy icons) */}
          <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-sm">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white mb-4">
              UPI Money Transfer
            </h2>
            <div className="grid grid-cols-4 gap-2 sm:gap-4">
              {[
                { label: 'Scan any QR', Icon: QrCode, onClick: () => onNavigate('/scan') },
                {
                  label: 'Pay Anyone',
                  Icon: UserPlus,
                  onClick: () =>
                    setServiceModal({
                      id: 'mobile-pay',
                      title: 'Pay Anyone (Mobile / UPI)',
                      subtitle: 'Direct bank-to-bank partner UPI (@ptsbi, @pthdfc, @ptyes, @ptaxis).',
                      mode: 'payment',
                      defaultAmount: 500,
                      defaultUpi: 'friend@ptsbi',
                      defaultPayee: 'Mobile Contact',
                      channel: 'P2P',
                      category: 'UPI Transfer',
                      fieldLabel: 'Mobile Number or UPI ID',
                      fieldPlaceholder: '9876543210 or name@ptsbi',
                    }),
                },
                {
                  label: 'To Bank & Self A/c',
                  Icon: Landmark,
                  onClick: () =>
                    setServiceModal({
                      id: 'bank-transfer',
                      title: 'To Bank & Self A/c',
                      subtitle: 'Verify IFSC & account number with deterministic risk rules.',
                      mode: 'payment',
                      defaultAmount: 2000,
                      defaultUpi: 'selfbank@pthdfc',
                      defaultPayee: 'Self Bank Account',
                      channel: 'P2P',
                      category: 'Bank Transfer',
                      fieldLabel: 'Account Number / IFSC',
                      fieldPlaceholder: 'SBIN0001234',
                    }),
                },
                { label: 'Balance & History', Icon: ReceiptText, onClick: () => onNavigate('/passbook') },
              ].map(({ label, Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className="flex flex-col items-center gap-2 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#151C2C] transition cursor-pointer group"
                >
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#002E6E] group-hover:bg-[#0052B4] text-white flex items-center justify-center shadow-sm transition">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-semibold text-center text-slate-800 dark:text-slate-200 leading-tight">
                    {label}
                  </span>
                </button>
              ))}
            </div>

            {/* Action Chips Row (includes Pay Contacts + Receive, Split, Pocket Money) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setContactsOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-sky-50 dark:bg-sky-950/45 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200/80 dark:border-sky-800 text-[11px] sm:text-xs font-bold text-[#002E6E] dark:text-[#5ED4FF] cursor-pointer whitespace-nowrap"
              >
                <BookUser className="w-3.5 h-3.5 shrink-0" />
                <span>Pay Contacts</span>
              </button>
              {[
                { label: 'Receive Money', Icon: QrCode, kind: 'receive-money' as CalculatorKind },
                { label: 'Split Bills', Icon: Users, kind: 'split-bills' as CalculatorKind },
                { label: 'Pocket Money', Icon: Wallet, kind: 'pocket-money' as CalculatorKind },
              ].map(({ label, Icon, kind }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCalcModal(kind)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-[#151C2C] hover:bg-sky-50 dark:hover:bg-sky-950/40 border border-slate-200/70 dark:border-slate-700 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  <Icon className="w-3.5 h-3.5 text-[#002E6E] dark:text-[#5ED4FF] shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Recharge & Bills (Exact Paytm 4-col outlined icons + Low Balance ticker) */}
          <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white">
                Recharge & Bills
              </h2>
              <button
                type="button"
                onClick={() => setAllBillsOpen(true)}
                className="text-xs font-bold text-[#0072CE] dark:text-[#5ED4FF] cursor-pointer whitespace-nowrap"
              >
                View All →
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-4">
              {[
                {
                  label: 'Mobile Recharge',
                  Icon: Smartphone,
                  tag: null,
                  onClick: () => openBill('mobile-recharge', 'Mobile Recharge', '10-Digit Mobile Number', '9876543210', 299, 'recharge@ptsbi'),
                },
                {
                  label: 'Credit Card Bill',
                  Icon: CreditCard,
                  tag: null,
                  onClick: () => openBill('cc-bill', 'Credit Card Bill', 'Last 4 digits of Card', '4821', 4200, 'ccbill@pthdfc'),
                },
                {
                  label: 'Electricity Bill',
                  Icon: Lightbulb,
                  tag: 'Get ₹150',
                  onClick: () => openBill('elec-bill', 'Electricity Bill', 'Consumer / CA Number', 'NB-9920144', 1120, 'electricity@ptyes'),
                },
                {
                  label: 'FASTag Recharge',
                  Icon: Car,
                  tag: null,
                  onClick: () => openBill('fastag', 'FASTag Recharge', 'Vehicle Number', 'DL01AB1234', 500, 'fastag@ptaxis'),
                },
              ].map(({ label, Icon, tag, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className="relative flex flex-col items-center gap-2 pt-3 pb-1.5 px-1 rounded-xl hover:bg-slate-50 dark:hover:bg-[#151C2C] transition cursor-pointer"
                >
                  {tag && (
                    <span className="absolute -top-0.5 px-1.5 py-0.5 rounded bg-amber-300 text-[#001B3D] text-[9px] font-extrabold leading-none whitespace-nowrap">
                      {tag}
                    </span>
                  )}
                  <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium text-center text-slate-800 dark:text-slate-200 leading-tight">
                    {label}
                  </span>
                </button>
              ))}
            </div>

            {/* Low Balance Reminder Ticker matching screenshot */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[11px] font-extrabold text-[#002E6E] dark:text-[#5ED4FF] shrink-0">
                  NB
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    Electricity · North Bihar Power
                  </div>
                  <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    Due soon · Low prepaid balance (Sample)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openBill('elec-reminder', 'Electricity Recharge', 'Consumer Number', 'NB-9920144', 500, 'electricity@ptyes')}
                className="px-3.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#002E6E] dark:text-[#5ED4FF] text-xs font-bold shrink-0 cursor-pointer"
              >
                Recharge
              </button>
            </div>
          </section>

          {/* 3. Exclusive Offer + 2-Col Bento (Postpaid / Flights / Refer & Win) */}
          <section className="space-y-3">
            <button
              type="button"
              onClick={() => setCalcModal('postpaid')}
              className="w-full rounded-2xl bg-[#E1F4FE] dark:bg-sky-950/45 border border-sky-200/80 dark:border-sky-800/60 px-4 py-3 flex items-center justify-between gap-3 hover:brightness-98 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0072CE] text-white flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-extrabold text-[#002E6E] dark:text-white">
                    Exclusive offer for You!
                  </div>
                  <div className="text-xs text-slate-600 dark:text-sky-200/80">
                    Check illustrative Postpaid & Cashback rewards
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#002E6E] dark:text-[#5ED4FF] shrink-0" />
            </button>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              <button
                type="button"
                onClick={() => setCalcModal('postpaid')}
                className="text-left rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 hover:shadow-md transition cursor-pointer flex flex-col justify-between"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0066CC] text-white flex items-center justify-center mb-3">
                  <HandCoins className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-extrabold text-sm text-[#002E6E] dark:text-white">
                    Postpaid Credit
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Illustrative limit & zero-fee repayment reminder
                  </p>
                </div>
              </button>

              <div className="grid grid-rows-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/travel')}
                  className="text-left rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-3.5 hover:shadow-md transition cursor-pointer flex items-center gap-3"
                >
                  <Plane className="w-6 h-6 text-[#002E6E] dark:text-[#5ED4FF] shrink-0" />
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                    Live Flight Deals & Sync
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setCalcModal('gold-roundup')}
                  className="text-left rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-3.5 hover:shadow-md transition cursor-pointer flex items-center gap-3"
                >
                  <Gift className="w-6 h-6 text-rose-500 shrink-0" />
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                    Gold Round-Up Streak
                  </div>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (Travel, Gold & Silver, Financial Services) */}
        <div className="lg:col-span-5 space-y-4">
          {/* 4. Travel & Tickets (with generated airplane wing photo) */}
          <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="relative h-24 w-full">
              <img
                src={travelWingImg}
                alt="Airplane wing above clouds heading to Mumbai skyline"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#001B3D]/85 via-[#001B3D]/35 to-transparent" />
              <div className="absolute bottom-2.5 inset-x-4 flex items-center justify-between text-white">
                <h2 className="font-display text-base font-extrabold">Travel & Tickets</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/travel')}
                  className="text-[11px] font-bold text-[#5ED4FF] hover:underline cursor-pointer"
                >
                  Live Search →
                </button>
              </div>
            </div>
            <div className="p-4 grid grid-cols-4 gap-2">
              {[
                { label: 'Flight', Icon: Plane },
                { label: 'Bus', Icon: Bus },
                { label: 'Train', Icon: TrainFront },
                { label: 'Hotels', Icon: Building2 },
              ].map(({ label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onNavigate('/travel')}
                  className="flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl bg-slate-50 dark:bg-[#151C2C] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition cursor-pointer"
                >
                  <Icon className="w-5 h-5 text-[#002E6E] dark:text-[#5ED4FF]" />
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">{label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 5. Gold & Silver (with generated 24K vault visual) */}
          <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="relative h-20 w-full">
              <img
                src={goldVaultImg}
                alt="24K pure gold bars and 999 silver ingots"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/88 via-[#0F172A]/55 to-[#0F172A]/25" />
              <div className="absolute inset-0 px-4 flex items-center justify-between text-white gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display text-base font-extrabold">Gold & Silver</h2>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        metalRates?.isLive ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40' : 'bg-white/15 text-amber-100'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${metalRates?.isLive ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'}`} />
                      {metalRates?.isLive ? 'LIVE' : 'EST'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-amber-200 tabular-nums mt-0.5">
                    {metalRates
                      ? `24K ₹${Math.round(metalRates.gold24kPerGramInr).toLocaleString('en-IN')}/g · 999 ₹${Math.round(metalRates.silver999PerGramInr).toLocaleString('en-IN')}/g`
                      : 'Syncing live spot rates…'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadRates(true)}
                  disabled={ratesLoading}
                  aria-label="Refresh live gold and silver rates"
                  title="Refresh live rates"
                  className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ratesLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
            <div className="p-4 grid grid-cols-4 gap-2">
              {[
                { label: 'Save Gold Daily', Icon: Coins, kind: 'gold-daily' as CalculatorKind },
                { label: 'Save Silver Daily', Icon: PiggyBank, kind: 'silver-daily' as CalculatorKind },
                { label: 'Save in Gold', Icon: BadgeIndianRupee, kind: 'gold-buy' as CalculatorKind },
                { label: 'Gold Round-Up', Icon: Zap, kind: 'gold-roundup' as CalculatorKind },
              ].map(({ label, Icon, kind }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCalcModal(kind)}
                  className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl hover:bg-amber-50/70 dark:hover:bg-[#151C2C] transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/40 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10.5px] font-semibold text-center text-slate-800 dark:text-slate-200 leading-tight">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* 6. Financial Services 4×2 Grid (Exact Paytm layout) */}
          <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-sm">
            <h2 className="font-display text-base font-extrabold text-[#0F172A] dark:text-white mb-4">
              Financial Services
            </h2>
            <div className="grid grid-cols-4 gap-y-4 gap-x-2">
              {[
                { label: 'Loan', Icon: BadgeIndianRupee, kind: 'loan-emi' as CalculatorKind },
                { label: '₹21 रोज़ SIP', Icon: TrendingUp, kind: 'sip-21' as CalculatorKind },
                { label: 'Car Insurance', Icon: Car, kind: 'car-insurance' as CalculatorKind },
                { label: 'Bike Insurance', Icon: Bike, kind: 'bike-insurance' as CalculatorKind },
                { label: 'Postpaid', Icon: Wallet, kind: 'postpaid' as CalculatorKind },
                { label: 'Stocks', Icon: LineChart, kind: 'stocks' as CalculatorKind },
                { label: 'Credit Card', Icon: CreditCard, kind: 'credit-card' as CalculatorKind },
                { label: 'Merchant Hub', Icon: Store, route: '/business' as AppRoute },
              ].map(({ label, Icon, kind, route }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => (route ? onNavigate(route) : setCalcModal(kind!))}
                  className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#151C2C] transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-[#151C2C] border border-sky-100 dark:border-slate-800 text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10.5px] font-medium text-center text-slate-700 dark:text-slate-300 leading-tight">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Row 3: Paytm-style Free Tools 3-Card Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white">
            Free Tools
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/safety')}
            className="text-xs font-bold text-[#0072CE] dark:text-[#5ED4FF] cursor-pointer"
          >
            All Safety Tools →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Card 1: Check Your Credit Score */}
          <button
            type="button"
            onClick={() => setCalcModal('credit-score')}
            className="rounded-2xl bg-[#EEF4FF] dark:bg-[#11192d] border border-sky-200/80 dark:border-slate-700/80 p-4 text-left hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="font-display text-sm font-extrabold text-[#002E6E] dark:text-white leading-snug">
                Check Your<br />Credit Score
              </div>
              <div className="text-[11px] font-semibold text-[#0072CE] dark:text-[#5ED4FF]">
                Interactive CIBIL simulator →
              </div>
            </div>
            <div className="w-16 h-16 rounded-full bg-white dark:bg-[#0b101d] border-4 border-emerald-500 flex flex-col items-center justify-center shadow-sm shrink-0">
              <span className="font-mono text-sm font-extrabold text-[#002E6E] dark:text-white leading-none">820</span>
              <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">FREE</span>
            </div>
          </button>

          {/* Card 2: Round Up Spends In Gold */}
          <button
            type="button"
            onClick={() => setCalcModal('gold-roundup')}
            className="rounded-2xl bg-[#FFF8E6] dark:bg-[#1e1a10] border border-amber-200/90 dark:border-amber-800/50 p-4 text-left hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white leading-snug">
                Round Up Spends<br />In Gold
              </div>
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                {metalRates
                  ? `Live: ₹${Math.round(metalRates.gold24kPerGramInr).toLocaleString('en-IN')}/g`
                  : 'Syncing gold rate…'}
              </div>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#001B3D] flex flex-col items-center justify-center shadow-sm shrink-0">
              <Coins className="w-6 h-6" />
              <span className="text-[9px] font-extrabold leading-none mt-0.5">24K</span>
            </div>
          </button>

          {/* Card 3: Track Your Spends (Real Passbook total) */}
          <button
            type="button"
            onClick={() => setCalcModal('spend-tracker')}
            className="rounded-2xl bg-[#ECFAF5] dark:bg-[#0e1f1b] border border-emerald-200/80 dark:border-emerald-800/50 p-4 text-left hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white leading-snug">
                Track Your<br />Spends
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                {trackedSpendTotal > 0
                  ? `₹${trackedSpendTotal.toLocaleString('en-IN')} tracked`
                  : '₹0 tracked yet'}
              </div>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#0b101d] border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-sm shrink-0">
              <BarChart3 className="w-6 h-6" />
            </div>
          </button>
        </div>

        {/* Sahayak AI Safety Tools Compact Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
          {[
            { label: 'Scam Checker', Icon: MessageSquareWarning, route: '/safety' as AppRoute },
            { label: 'Overview Stats', Icon: BarChart3, route: '/overview' as AppRoute },
            { label: 'Merchant Analyst', Icon: Store, route: '/business/analyst' as AppRoute },
            { label: 'Dispute Pack', Icon: Scale, route: '/disputes' as AppRoute },
            { label: 'DPDP Privacy', Icon: Lock, route: '/privacy' as AppRoute },
            { label: 'Hackathon Pitch', Icon: Presentation, route: '/pitch' as AppRoute },
          ].map(({ label, Icon, route }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(route)}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 hover:border-[#00B9F5] transition cursor-pointer text-left"
            >
              <Icon className="w-4 h-4 text-[#002E6E] dark:text-[#5ED4FF] shrink-0" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Row 4: Do More with Paytm (Matches Paytm mobile layout) */}
      <section className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold text-[#0F172A] dark:text-white">
            Do More with Paytm
          </h2>
          <button
            type="button"
            onClick={() => setCalcModal('deals-hub')}
            className="text-xs font-bold text-[#0072CE] dark:text-[#5ED4FF] cursor-pointer"
          >
            Explore Deals →
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {[
            { label: 'Claim Deals', Icon: Tag, onClick: () => setCalcModal('deals-hub') },
            { label: 'Gift Vouchers', Icon: Gift, onClick: () => setCalcModal('gift-vouchers') },
            { label: 'Cashback & Offers', Icon: TicketPercent, onClick: () => setCalcModal('cashback-offers') },
            { label: 'See All Services', Icon: Store, onClick: () => onNavigate('/business') },
          ].map(({ label, Icon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#151C2C] transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-[#151C2C] border border-sky-100 dark:border-slate-800 text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold text-center text-slate-800 dark:text-slate-200 leading-tight">
                {label}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onNavigate('/overview')}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs font-bold text-amber-900 dark:text-amber-200 cursor-pointer hover:brightness-97 transition"
          >
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            Jackpot & Streaks
          </button>
          <button
            type="button"
            onClick={() => setCalcModal('safety-guide')}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 text-xs font-bold text-rose-800 dark:text-rose-200 cursor-pointer hover:brightness-97 transition"
          >
            <TicketPercent className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            Voucher Safety Check
          </button>
        </div>
      </section>

      {/* Modest Honesty Footer + FAQs */}
      <footer className="pt-2 text-center text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Live metal spot &amp; travel weather sync · Payment confirmations run in safe practice mode.
        </span>
        {onOpenFaqs && (
          <button
            type="button"
            onClick={onOpenFaqs}
            className="inline-flex items-center gap-1 font-bold text-[#0072CE] dark:text-[#5ED4FF] hover:underline cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Important FAQs
          </button>
        )}
      </footer>

      {/* Active Modals */}
      {disambigMatches && (
        <ContactDisambiguator
          contacts={disambigMatches}
          amount={pendingVoiceAmount}
          onSelect={handlePickContact}
          onClose={() => setDisambigMatches(null)}
        />
      )}

      {serviceModal && (
        <ServiceActionModal
          config={serviceModal}
          onClose={() => setServiceModal(null)}
          onReadyForSummary={(payment) => {
            setServiceModal(null);
            onStartConfirmation(payment);
          }}
        />
      )}

      {calcModal && (
        <InteractiveCalculatorModal
          kind={calcModal}
          userHandle={user?.upiHandle || 'sahayakdemo@ptsbi'}
          metalRates={metalRates}
          transactions={transactions}
          onClose={() => setCalcModal(null)}
          onStartPracticePayment={onStartConfirmation}
        />
      )}

      {contactsOpen && (
        <ContactsPayModal
          onClose={() => setContactsOpen(false)}
          onSelectContact={onStartConfirmation}
        />
      )}

      {allBillsOpen && (
        <AllBillsModal
          onClose={() => setAllBillsOpen(false)}
          onSelectService={(cfg) => setServiceModal(cfg)}
        />
      )}
    </div>
  );
}
