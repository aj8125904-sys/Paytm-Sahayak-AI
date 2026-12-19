import { useEffect, useState, type FormEvent } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Bell, BellOff, Plus, Send, ShieldCheck, Trash2, Volume2 } from 'lucide-react';
import {
  apiAddReminder,
  apiAnalystChat,
  apiDeleteReminder,
  apiGetAnalyticsDeep,
  apiGetReminders,
} from '../utils/api';
import { playAssistantTone, speakMultilingual } from '../utils/sound';
import type { AppRoute } from '../types';

interface AnalyticsData {
  days: number;
  containsPii: false;
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    avgTicketSize: number;
    repeatCustomerSharePct: number;
    peakHourWindow: string;
  };
  dailySeries: Array<{ date: string; revenue: number; txCount: number; avgTicket: number; isProjection: boolean }>;
  categoryBreakdown: Array<{ category: string; amount: number; sharePct: number }>;
  forecastSeries: Array<{ date: string; projectedRevenue: number; isProjection: true }>;
}

interface Reminder {
  id: string;
  title: string;
  dueDate: string;
  amount?: number;
  category: 'GST' | 'Supplier' | 'Rent' | 'Utility' | 'Collection';
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  locale?: string;
  blocked?: boolean;
}

interface BusinessAnalystPageProps {
  navigate: (route: AppRoute) => void;
}

const ALLOWED_RANGES = [7, 14, 30, 60, 90];

export function BusinessAnalystPage({ navigate }: BusinessAnalystPageProps) {
  const [days, setDays] = useState(30);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [remAmount, setRemAmount] = useState('');
  const [remCategory, setRemCategory] = useState<Reminder['category']>('Supplier');
  const [remSavedNotice, setRemSavedNotice] = useState<string | null>(null);

  // Explicit opt-in ONLY — never calls Notification.requestPermission() on page load!
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Ask me about your aggregated revenue trends, peak hours, or 7-day forecast in English, Hinglish, Hindi, Kannada, or Bengali. Zero customer PII is ever included.',
      locale: 'en-IN',
    },
  ]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiGetAnalyticsDeep(days)
      .then((d) => {
        if (active) setAnalytics(d);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  useEffect(() => {
    apiGetReminders()
      .then((list) => setReminders(list))
      .catch(() => {});
  }, []);

  const handleNotificationToggle = async () => {
    setNotifNotice(null);
    if (notifEnabled) {
      setNotifEnabled(false);
      setNotifNotice('Browser reminder notifications turned off.');
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifNotice('Browser notifications are unavailable in this environment.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotifEnabled(true);
        setNotifNotice('Reminder notifications enabled.');
      } else {
        setNotifEnabled(false);
        setNotifNotice('Notification permission was not granted.');
      }
    } catch {
      setNotifNotice('Unable to request notification permission.');
    }
  };

  const handleAddReminder = async (e: FormEvent) => {
    e.preventDefault();
    setRemSavedNotice(null);
    if (remTitle.trim().length < 2) return;
    try {
      const res = await apiAddReminder({
        title: remTitle.trim(),
        dueDate: remDate,
        amount: remAmount ? Number(remAmount) : undefined,
        category: remCategory,
      });
      setReminders(res.reminders || []);
      setRemTitle('');
      setRemAmount('');
      setRemSavedNotice('Reminder saved.');
    } catch {
      setRemSavedNotice('Could not save reminder.');
    }
  };

  const handleQuickOneTapReminder = async () => {
    setRemSavedNotice(null);
    try {
      const res = await apiAddReminder({
        title: 'Weekly Bank UTR Reconciliation',
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
        category: 'Collection',
      });
      setReminders(res.reminders || []);
      setRemSavedNotice('1-tap reminder saved to your schedule.');
    } catch {
      setRemSavedNotice('Could not save reminder.');
    }
  };

  const handleDeleteReminder = async (id: string) => {
    const res = await apiDeleteReminder(id);
    if (res.reminders) setReminders(res.reminders);
  };

  const handleChatSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || chatBusy) return;
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setChatBusy(true);
    try {
      const res = await apiAnalystChat(q, days);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, locale: res.locale, blocked: res.blocked }]);
      void playAssistantTone(res.blocked ? 'warning' : 'reply');
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err instanceof Error ? err.message : 'Unable to answer right now.' },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/business')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#002970] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Business Hub</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002970] tracking-tight">
            Business Analyst
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Aggregated store insights only · Zero customer phone numbers or bank details exposed.
          </p>
        </div>

        {/* Range Switcher */}
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl self-start">
          {ALLOWED_RANGES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono transition-colors cursor-pointer ${
                days === d ? 'bg-[#002970] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      {analytics && !loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Total Revenue ({analytics.days}d)</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono text-[#002970] tabular-nums mt-1">
              ₹{analytics.summary.totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Transactions</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono text-[#002970] tabular-nums mt-1">
              {analytics.summary.totalTransactions.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Avg Ticket Size</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono text-[#002970] tabular-nums mt-1">
              ₹{analytics.summary.avgTicketSize.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Peak Window</p>
            <p className="text-lg font-bold text-[#002970] mt-1">{analytics.summary.peakHourWindow}</p>
          </div>
        </div>
      )}

      {/* 3 Responsive Recharts Graphs */}
      {analytics && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart 1: Daily Revenue */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 min-w-0">
            <h2 className="text-sm font-bold text-[#002970]">Daily Revenue Trend</h2>
            <p className="text-xs text-slate-500 mb-3">Actual settled volume (INR)</p>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={analytics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={48} />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#002970" fill="#00BAF2" fillOpacity={0.22} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Channel Mix */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 min-w-0">
            <h2 className="text-sm font-bold text-[#002970]">Payment Channel Mix</h2>
            <p className="text-xs text-slate-500 mb-3">Aggregated revenue by channel</p>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={analytics.categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    interval={0}
                    tickFormatter={(val: string) => {
                      if (val.includes('QR')) return 'QR';
                      if (val.includes('Repeat')) return 'Regulars';
                      if (val.includes('Delivery')) return 'Delivery';
                      if (val.includes('Voice')) return 'Voice';
                      return val;
                    }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={48} />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#002970" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: 7-Day Forecast (isProjection: true) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 min-w-0">
            <h2 className="text-sm font-bold text-[#002970]">7-Day Revenue Forecast</h2>
            <p className="text-xs text-slate-500 mb-3">Estimate only · isProjection: true</p>
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={analytics.forecastSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={48} />
                  <Tooltip />
                  <Line type="monotone" dataKey="projectedRevenue" stroke="#00BAF2" strokeDasharray="5 4" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Analyst Chat + Proactive Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chat */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#002970]">Analyst Chat</h2>
              <p className="text-xs text-slate-500">Multilingual Q&A with prompt injection defense</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              Zero PII
            </span>
          </div>

          <div className="p-5 space-y-3 max-h-[340px] overflow-y-auto bg-[#F5F7FA]">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`p-3.5 rounded-xl text-sm max-w-[90%] ${
                  msg.role === 'user'
                    ? 'ml-auto bg-[#002970] text-white'
                    : msg.blocked
                    ? 'bg-red-50 border border-red-200 text-red-900'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>
                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakMultilingual(msg.text, msg.locale || 'en-IN')}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#002970] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play voice summary</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleChatSubmit} className="p-4 border-t border-slate-100 flex items-center gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder='Ask in English/Hindi/Hinglish: "Mera peak hour kya tha?"'
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
            />
            <button
              type="submit"
              disabled={chatBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#002970] hover:bg-[#001D52] disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer min-h-[42px]"
            >
              <Send className="w-4 h-4" />
              <span>{chatBusy ? '...' : 'Ask'}</span>
            </button>
          </form>
        </section>

        {/* Reminders */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#002970]">Proactive Reminders</h2>
              <p className="text-xs text-slate-500">Save merchant payment & GST alerts</p>
            </div>
            <button
              type="button"
              onClick={handleNotificationToggle}
              aria-label={notifEnabled ? 'Disable browser notifications' : 'Enable browser notifications'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                notifEnabled
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {notifEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>{notifEnabled ? 'Alerts On' : 'Alerts Off'}</span>
            </button>
          </div>

          {notifNotice && <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">{notifNotice}</p>}
          {remSavedNotice && <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{remSavedNotice}</p>}

          <button
            type="button"
            onClick={handleQuickOneTapReminder}
            className="w-full py-2.5 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#002970] text-xs font-bold cursor-pointer"
          >
            + 1-Tap Save: Weekly Bank UTR Reconciliation
          </button>

          <form onSubmit={handleAddReminder} className="space-y-2.5 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Custom reminder title"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={remDate}
                onChange={(e) => setRemDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <select
                value={remCategory}
                onChange={(e) => setRemCategory(e.target.value as Reminder['category'])}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              >
                <option value="Supplier">Supplier</option>
                <option value="GST">GST</option>
                <option value="Rent">Rent</option>
                <option value="Utility">Utility</option>
                <option value="Collection">Collection</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={remAmount}
                onChange={(e) => setRemAmount(e.target.value)}
                placeholder="Amount ₹ (optional)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#002970] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 pt-2">
            {reminders.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{r.title}</p>
                  <p className="text-slate-500 font-mono">
                    {r.dueDate} · {r.category}
                    {r.amount ? ` · ₹${r.amount.toLocaleString('en-IN')}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteReminder(r.id)}
                  aria-label={`Delete reminder ${r.title}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
