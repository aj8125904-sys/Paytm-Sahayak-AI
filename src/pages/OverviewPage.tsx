import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Bell,
  FileText,
  GraduationCap,
  Link2,
  MessageSquareWarning,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiGetOverview } from '../utils/api';
import type { AppRoute, OverviewResponse } from '../types';

interface OverviewPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiGetOverview()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70 dark:bg-[#101522] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const m = data.metrics;
  const statCards = [
    { label: 'Safety Checks', value: m.safetyChecksCompleted, Icon: ShieldCheck, accent: 'text-[#0066CC] dark:text-[#62CFFF]', bg: 'bg-sky-50 dark:bg-sky-950/40' },
    { label: 'Risk Flags Detected', value: m.riskFlagsDetected, Icon: ShieldAlert, accent: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
    { label: 'QR Checks Done', value: m.qrChecksCompleted, Icon: QrCode, accent: 'text-indigo-600 dark:text-[#9681FF]', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
    { label: 'Messages Analysed', value: m.scamMessagesAnalysed, Icon: MessageSquareWarning, accent: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
    { label: 'Links Checked', value: m.suspiciousLinksChecked, Icon: Link2, accent: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-950/40' },
    { label: 'Saved Documents', value: m.savedDocumentsCount, Icon: FileText, accent: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-800/70' },
    { label: 'Active Reminders', value: m.activeRemindersCount, Icon: Bell, accent: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
    { label: 'Learning Progress', value: m.learningStatus, Icon: GraduationCap, accent: 'text-violet-600 dark:text-[#9681FF]', bg: 'bg-violet-50 dark:bg-violet-950/40' },
  ];

  const hasRiskData = data.riskBreakdown.some((r) => r.value > 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#9681FF] mb-1">
            {data.isDemo ? 'Demo Sandbox Snapshot' : 'Your Personal Workspace'}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
            Your Digital Safety Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Real metrics computed strictly from actions completed inside your account.
          </p>
        </div>
        {data.isFresh && (
          <button
            type="button"
            onClick={() => onNavigate('/safety')}
            className="rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] font-bold px-4 py-2.5 text-xs cursor-pointer"
          >
            Run Your First Safety Check
          </button>
        )}
      </div>

      {data.isFresh && (
        <div className="rounded-2xl bg-sky-50 dark:bg-[#101522] border border-sky-200 dark:border-slate-800 p-5 text-sm text-slate-700 dark:text-slate-300">
          <strong className="text-[#002D62] dark:text-white">Fresh Account — Zero Fake Data:</strong> Complete a QR scan, message analysis, link check, or awareness quiz to watch your real safety overview fill up.
        </div>
      )}

      {/* SkillSwap-inspired 2-col mobile / 4-col desktop metrics grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {statCards.map(({ label, value, Icon, accent, bg }) => (
          <div
            key={label}
            className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 flex flex-col justify-between shadow-sm"
          >
            <div className={`w-9 h-9 rounded-xl ${bg} ${accent} flex items-center justify-center mb-3`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {value}
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Weekly Trend */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm">
          <h2 className="font-display font-bold text-base text-[#002D62] dark:text-white mb-1">
            7-Day Safety Check Activity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Checks performed vs caution/high-risk flags raised
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="checks" name="Checks" fill="#0066CC" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="flags" name="Flags" fill="#F59E0B" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Severity Distribution */}
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm flex flex-col">
          <h2 className="font-display font-bold text-base text-[#002D62] dark:text-white mb-1">
            Risk Distribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Breakdown of recorded checks
          </p>
          {hasRiskData ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.riskBreakdown.filter((r) => r.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {data.riskBreakdown
                      .filter((r) => r.value > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              No risk checks completed yet.
            </div>
          )}
          <div className="flex items-center justify-center gap-4 text-[11px] font-semibold mt-2">
            {data.riskBreakdown.map((r) => (
              <span key={r.name} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                {r.name} ({r.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-base text-[#002D62] dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Earned Safety Milestones
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {data.achievements.length} unlocked
          </span>
        </div>
        {data.achievements.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
            No milestones earned yet. Complete your first QR, message, or quiz check to unlock milestones.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {data.achievements.map((a) => (
              <div
                key={a.id}
                className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2"
              >
                <Award className="w-3.5 h-3.5" />
                {a.title}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
