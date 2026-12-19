import { useEffect, useState } from 'react';
import { CheckCircle2, History, Lock, ShieldCheck } from 'lucide-react';
import { apiGetPrivacyConsents, apiSavePrivacyConsents } from '../utils/api';
import type { ConsentLedgerItem } from '../types';

interface ConsentsState {
  dpdpAnalyticsConsent: boolean;
  voiceProcessingConsent: boolean;
  fraudAlertNotifications: boolean;
  marketingOffersConsent: boolean;
  updatedAt?: string;
}

const DEFAULT_CONSENTS: ConsentsState = {
  dpdpAnalyticsConsent: false,
  voiceProcessingConsent: false,
  fraudAlertNotifications: false,
  marketingOffersConsent: false,
};

export function PrivacyPage() {
  const [consents, setConsents] = useState<ConsentsState>(DEFAULT_CONSENTS);
  const [ledger, setLedger] = useState<ConsentLedgerItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiGetPrivacyConsents()
      .then((res) => {
        if (res?.consents) setConsents(res.consents);
        if (Array.isArray(res?.ledger)) setLedger(res.ledger);
      })
      .catch(() => {});
  }, []);

  const handleToggle = async (key: keyof Omit<ConsentsState, 'updatedAt'>) => {
    const next: ConsentsState = {
      ...consents,
      [key]: !consents[key],
      updatedAt: new Date().toISOString(),
    };
    setConsents(next);
    setSaving(true);
    setNotice(null);

    try {
      const saved = await apiSavePrivacyConsents({
        dpdpAnalyticsConsent: next.dpdpAnalyticsConsent,
        voiceProcessingConsent: next.voiceProcessingConsent,
        fraudAlertNotifications: next.fraudAlertNotifications,
        marketingOffersConsent: next.marketingOffersConsent,
      });
      setConsents(saved.consents);
      setLedger(saved.ledger || []);
      setNotice('Privacy preference updated and recorded in your consent ledger.');
    } catch {
      setNotice('Could not save preference to server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const rows: Array<{
    key: keyof Omit<ConsentsState, 'updatedAt'>;
    title: string;
    desc: string;
  }> = [
    {
      key: 'dpdpAnalyticsConsent',
      title: 'Aggregated Safety Analytics (DPDP)',
      desc: 'Allow anonymized, zero-PII daily check totals to power your personal overview and merchant charts.',
    },
    {
      key: 'voiceProcessingConsent',
      title: 'Voice Command Processing',
      desc: 'Allow spoken queries in Ask Rakshak to be parsed. Microphone hardware always stops on /secure-pin.',
    },
    {
      key: 'fraudAlertNotifications',
      title: 'Proactive Risk Alerts',
      desc: 'Notify you when a high-risk scam keyword, lookalike link, or large new payee is flagged.',
    },
    {
      key: 'marketingOffersConsent',
      title: 'Optional Partner Announcements',
      desc: 'Receive non-essential product updates and partner offers (off by default).',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-36 sm:pb-28 space-y-6">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#62CFFF] mb-1">
          DPDP Act Ready Controls
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
          Privacy & Consent Ledger
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your granular data consents. Your consent audit trail is protected even if you clear activity history.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-sm">
        {rows.map((row) => {
          const checked = consents[row.key];
          return (
            <div key={row.key} className="p-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{row.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-xl leading-relaxed">{row.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={row.title}
                disabled={saving}
                onClick={() => void handleToggle(row.key)}
                className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
                  checked ? 'bg-[#002D62] dark:bg-[#62CFFF]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Protected Consent Ledger */}
      <div className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#002D62] dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-[#00B9F5]" />
            Protected Consent Audit Ledger
          </h2>
          <span className="text-[11px] font-mono text-slate-400">{ledger.length} events</span>
        </div>
        {ledger.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No consent changes recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {ledger.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {new Date(item.updatedAt).toLocaleString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-sky-50/60 dark:bg-[#101522] border border-sky-200/70 dark:border-slate-800 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
        <Lock className="w-4 h-4 text-[#002D62] dark:text-[#62CFFF] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Your UPI PIN, SMS OTP codes, and raw credentials are strictly excluded from AI models, analytics pipelines, and application logs.
        </p>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        <span>
          Last updated:{' '}
          {consents.updatedAt ? new Date(consents.updatedAt).toLocaleString('en-IN') : 'Not modified yet'}
        </span>
      </div>
    </div>
  );
}
