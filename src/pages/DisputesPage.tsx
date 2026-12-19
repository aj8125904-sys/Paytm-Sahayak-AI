import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Download, FileCheck2, ShieldAlert } from 'lucide-react';
import { apiCreateEvidencePack, apiGetDisputes } from '../utils/api';

interface DisputeItem {
  id: string;
  referenceId: string;
  utr: string;
  amount: number;
  payeeName: string;
  reason: string;
  status: string;
  createdAt: string;
  evidenceSummary: string;
}

export function DisputesPage() {
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [utr, setUtr] = useState('435198204112');
  const [amount, setAmount] = useState('420');
  const [payeeName, setPayeeName] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGetDisputes()
      .then((list) => setDisputes(list))
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!utr.trim() || !payeeName.trim() || reason.trim().length < 5) {
      setError('Fill UTR, payee name, and at least a brief description of the issue.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiCreateEvidencePack({
        utr: utr.trim(),
        amount: Number(amount),
        payeeName: payeeName.trim(),
        reason: reason.trim(),
      });
      setDisputes(res.disputes || []);
      setPayeeName('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate evidence pack.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPack = (item: DisputeItem) => {
    const blob = new Blob([item.evidenceSummary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.referenceId}-evidence.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002970] tracking-tight">
          Disputes & Evidence Pack
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Organize transaction records for reporting to your bank, NCRP 1930, or the RBI Integrated Ombudsman Scheme (RB-IOS 2026).
        </p>
      </div>

      {/* Regulatory Compliance Notice — explicitly no guarantee of refund or freeze */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Important: Generating an evidence pack helps you submit complete details faster. Reporting under the RBI 3-working-day framework, calling NCRP 1930, or filing under RB-IOS 2026 does <strong>not</strong> guarantee an account freeze or refund outcome. Final decisions rest with banks and authorities.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleGenerate} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#002970]" />
            <h2 className="text-base font-bold text-[#002970]">Generate Evidence Pack</h2>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="dsp-utr" className="block text-xs font-semibold text-slate-700 mb-1">
              12-Digit UTR / RRN
            </label>
            <input
              id="dsp-utr"
              type="text"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dsp-amt" className="block text-xs font-semibold text-slate-700 mb-1">
                Amount (₹)
              </label>
              <input
                id="dsp-amt"
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
              />
            </div>
            <div>
              <label htmlFor="dsp-payee" className="block text-xs font-semibold text-slate-700 mb-1">
                Payee Name
              </label>
              <input
                id="dsp-payee"
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder="Merchant / Person"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dsp-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              What happened?
            </label>
            <textarea
              id="dsp-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the unauthorized debit, failed payment, or scam attempt..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#002970] hover:bg-[#001D52] disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
          >
            {loading ? 'Generating Pack...' : 'Create Evidence Pack'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-[#002970]">Prepared Evidence Packs</h2>
          {disputes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No evidence packs yet. Submit the form to generate a structured checklist ready for bank submission.
            </div>
          ) : (
            disputes.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#00BAF2]">{item.referenceId}</p>
                    <h3 className="text-base font-bold text-[#002970]">{item.payeeName}</h3>
                    <p className="text-xs font-mono text-slate-500">
                      UTR {item.utr} · ₹{item.amount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPack(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#002970] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200/80 text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
                  {item.evidenceSummary}
                </pre>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <FileCheck2 className="w-4 h-4" />
                  <span>Ready for submission to bank / NCRP 1930</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
