import { useCallback, useEffect, useState } from 'react';
import { Download, Search, Trash2, CheckCircle2, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { apiClearActivity, apiDeleteActivity, apiGetActivity } from '../utils/api';
import type { ActivityEntry } from '../types';

export function ActivityPage() {
  const [items, setItems] = useState<ActivityEntry[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGetActivity({ q, category, status });
      setItems(res.activity);
      setIsDemo(res.isDemo);
    } finally {
      setLoading(false);
    }
  }, [q, category, status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id: string) => {
    await apiDeleteActivity(id).catch(() => {});
    load();
  };

  const handleClearAll = async () => {
    await apiClearActivity().catch(() => {});
    setConfirmClear(false);
    load();
  };

  const handleExport = () => {
    const csvRows = [
      ['Timestamp (IST)', 'Category', 'Title', 'Summary', 'Status', 'Risk Score'].join(','),
      ...items.map((a) =>
        [
          new Date(a.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
          a.category,
          `"${a.title.replace(/"/g, '""')}"`,
          `"${a.summary.replace(/"/g, '""')}"`,
          a.status,
          a.riskScore ?? '',
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rakshak-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderIcon = (st: ActivityEntry['status']) => {
    if (st === 'high_risk') return <ShieldAlert className="w-4 h-4 text-rose-500" />;
    if (st === 'warning') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    if (st === 'safe' || st === 'completed') return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    return <Info className="w-4 h-4 text-[#00B9F5]" />;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#62CFFF] mb-1">
            {isDemo ? 'Demo Sandbox Log' : 'Private Activity Log'}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
            Activity History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            All timestamps in IST. Clearing activity never deletes your protected consent ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101522] text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {items.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {confirmClear && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">
            Clear your activity history? Your protected privacy consent ledger will remain intact.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-rose-600 text-white cursor-pointer"
            >
              Confirm Clear
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search activity…"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101522] pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101522] px-3 py-2.5 text-sm text-slate-900 dark:text-white"
        >
          <option value="all">All Categories</option>
          <option value="qr_check">QR Checks</option>
          <option value="message_check">Message Checks</option>
          <option value="link_check">Link Checks</option>
          <option value="travel_search">Live Travel Search</option>
          <option value="ask_rakshak">Ask Rakshak</option>
          <option value="payment_review">Payment Reviews</option>
          <option value="reminder">Reminders</option>
          <option value="quiz">Safety Quiz</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101522] px-3 py-2.5 text-sm text-slate-900 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="safe">Safe</option>
          <option value="warning">Caution</option>
          <option value="high_risk">High Risk</option>
          <option value="info">Info</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* List */}
      <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading activity…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white">No activity records yet</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your QR scans, scam message checks, live travel searches, and quiz attempts will appear here.
            </p>
          </div>
        ) : (
          items.map((entry) => (
            <div key={entry.id} className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#151C2C]/70 transition">
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 shrink-0">{renderIcon(entry.status)}</div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{entry.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">{entry.summary}</p>
                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                    {new Date(entry.timestamp).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    IST
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(entry.id)}
                aria-label={`Delete ${entry.title}`}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
