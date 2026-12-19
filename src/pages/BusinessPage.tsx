import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, BarChart3, CheckCircle2, QrCode } from 'lucide-react';
import { apiGetBusinessSummary } from '../utils/api';
import type { AppRoute } from '../types';

interface BusinessSummary {
  businessName: string;
  upiId: string;
  bankVerifiedName: string;
  soundboxDisclaimer: string;
  weeklyMetrics: Array<{ id: string; label: string; value: string; delta: string }>;
  settlements: Array<{ id: string; date: string; amount: number; utr: string; status: string }>;
}

interface BusinessPageProps {
  navigate: (route: AppRoute) => void;
}

export function BusinessPage({ navigate }: BusinessPageProps) {
  const [summary, setSummary] = useState<BusinessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiGetBusinessSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load merchant data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-24 rounded-2xl bg-slate-200/70 animate-pulse mb-6" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error || 'Business summary unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Merchant Settlement Hub</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002970] tracking-tight mt-0.5">
            {summary.businessName}
          </h1>
          <p className="text-xs font-mono text-slate-600 mt-1">
            {summary.upiId} · Bank-verified: {summary.bankVerifiedName}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/scan')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#002970] cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>QR Scanner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/business/analyst')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#002970] hover:bg-[#001D52] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
          >
            <BarChart3 className="w-4 h-4 text-[#00BAF2]" />
            <span>Open Business Analyst</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mandatory Soundbox Legal Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-sm font-medium text-amber-900">
          {summary.soundboxDisclaimer} Always reconcile orders against your official bank settlement UTR.
        </p>
      </div>

      {/* 5 Weekly Numbers */}
      <section aria-labelledby="weekly-metrics-heading">
        <h2 id="weekly-metrics-heading" className="text-base font-bold text-[#002970] mb-3">
          Last 7 Days Performance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {summary.weeklyMetrics.map((metric) => (
            <div key={metric.id} className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">{metric.label}</p>
              <p className="text-2xl font-extrabold font-mono text-[#002970] tabular-nums mt-1.5">
                {metric.value}
              </p>
              <p className="text-xs font-semibold text-emerald-700 mt-1">{metric.delta} vs prior week</p>
            </div>
          ))}
        </div>
      </section>

      {/* Settlement Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#002970]">Recent Bank Settlements</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F5F7FA] text-slate-600 text-xs">
              <tr>
                <th className="text-left font-semibold px-6 py-3">Settlement Window</th>
                <th className="text-left font-semibold px-6 py-3">UTR Reference</th>
                <th className="text-right font-semibold px-6 py-3">Amount</th>
                <th className="text-right font-semibold px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.settlements.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 text-slate-800">{s.date}</td>
                  <td className="px-6 py-3.5 font-mono text-slate-600 tabular-nums">{s.utr}</td>
                  <td className="px-6 py-3.5 text-right font-mono font-bold text-[#002970] tabular-nums">
                    ₹{s.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
