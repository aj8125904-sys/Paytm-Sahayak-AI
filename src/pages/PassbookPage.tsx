import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Search } from 'lucide-react';
import type { TransactionRecord } from '../types';

interface PassbookPageProps {
  transactions: TransactionRecord[];
}

export function PassbookPage({ transactions }: PassbookPageProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'DEBIT' | 'CREDIT'>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== 'ALL' && tx.direction !== filter) return false;
      if (!q) return true;
      return (
        tx.payeeName.toLowerCase().includes(q) ||
        tx.upiId.toLowerCase().includes(q) ||
        tx.utr.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, filter]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002970] dark:text-white tracking-tight">
          Passbook & UTR Receipts
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Search every verified transfer by recipient, UPI handle, or 12-digit UTR number.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search payee, @ptsbi, or UTR..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#101522] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00BAF2]"
          />
        </div>

        <div className="inline-flex p-1 bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-700 rounded-xl self-start">
          {(['ALL', 'DEBIT', 'CREDIT'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                filter === tab
                  ? 'bg-[#002970] dark:bg-[#00B9F5] text-white dark:text-[#001B3D]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151C2C]'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'DEBIT' ? 'Paid' : 'Received'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions match your search.
          </div>
        ) : (
          filtered.map((tx) => (
            <div key={tx.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    tx.direction === 'CREDIT'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-[#151C2C] text-[#002970] dark:text-[#5ED4FF]'
                  }`}
                >
                  {tx.direction === 'CREDIT' ? (
                    <ArrowDownLeft className="w-5 h-5" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{tx.payeeName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{tx.bankVerifiedName}</p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {tx.upiId} · UTR {tx.utr} · Risk {tx.riskScore}/100 ({tx.riskLevel})
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`text-base font-extrabold font-mono tabular-nums ${
                    tx.direction === 'CREDIT'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-[#002970] dark:text-[#5ED4FF]'
                  }`}
                >
                  {tx.direction === 'CREDIT' ? '+' : '−'}₹{tx.totalDebited.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {new Date(tx.timestamp).toLocaleDateString('en-IN')} · {tx.category}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
