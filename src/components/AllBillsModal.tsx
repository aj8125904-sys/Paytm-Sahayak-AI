import { useEffect, useMemo, useState } from 'react';
import {
  BadgeIndianRupee,
  Building,
  Car,
  CreditCard,
  Droplets,
  Flame,
  GraduationCap,
  Lightbulb,
  Phone,
  Search,
  Smartphone,
  Tv,
  Wifi,
  X,
} from 'lucide-react';
import type { ServiceModalConfig } from './ServiceActionModal';

interface AllBillsModalProps {
  onClose: () => void;
  onSelectService: (config: ServiceModalConfig) => void;
}

type BillCategory = 'All' | 'Recharges' | 'Utilities' | 'Finance & Tax';

interface BillItem {
  id: string;
  label: string;
  desc: string;
  group: Exclude<BillCategory, 'All'>;
  Icon: typeof Smartphone;
  defaultAmount: number;
  defaultUpi: string;
  fieldLabel: string;
  fieldPlaceholder: string;
  tag?: string;
}

const BILL_SERVICES: BillItem[] = [
  {
    id: 'mobile-prepaid',
    label: 'Mobile Prepaid',
    desc: 'Jio, Airtel, Vi & BSNL instant plans',
    group: 'Recharges',
    Icon: Smartphone,
    defaultAmount: 299,
    defaultUpi: 'recharge@ptsbi',
    fieldLabel: '10-Digit Mobile Number',
    fieldPlaceholder: '9876543210',
  },
  {
    id: 'mobile-postpaid',
    label: 'Mobile Postpaid',
    desc: 'Pay monthly postpaid telecom bills',
    group: 'Recharges',
    Icon: Phone,
    defaultAmount: 499,
    defaultUpi: 'postpaid@ptsbi',
    fieldLabel: 'Postpaid Mobile Number',
    fieldPlaceholder: '9876543210',
  },
  {
    id: 'dth-recharge',
    label: 'DTH Recharge',
    desc: 'Tata Play, Airtel Digital, Dish TV',
    group: 'Recharges',
    Icon: Tv,
    defaultAmount: 350,
    defaultUpi: 'dth@ptaxis',
    fieldLabel: 'Subscriber ID / VC Number',
    fieldPlaceholder: '1092837465',
  },
  {
    id: 'fastag-recharge',
    label: 'FASTag Recharge',
    desc: 'NHAI & all bank toll tags',
    group: 'Recharges',
    Icon: Car,
    defaultAmount: 500,
    defaultUpi: 'fastag@ptaxis',
    fieldLabel: 'Vehicle Number',
    fieldPlaceholder: 'DL01AB1234',
  },
  {
    id: 'electricity-bill',
    label: 'Electricity Bill',
    desc: 'All state boards & prepaid meters',
    group: 'Utilities',
    Icon: Lightbulb,
    defaultAmount: 1120,
    defaultUpi: 'electricity@ptyes',
    fieldLabel: 'Consumer / CA Number',
    fieldPlaceholder: 'NB-9920144',
    tag: 'Get ₹150',
  },
  {
    id: 'broadband-bill',
    label: 'Broadband / Wi-Fi',
    desc: 'JioFiber, Airtel Xstream, ACT',
    group: 'Utilities',
    Icon: Wifi,
    defaultAmount: 699,
    defaultUpi: 'broadband@pthdfc',
    fieldLabel: 'Account / Landline ID',
    fieldPlaceholder: '011-23456789',
  },
  {
    id: 'lpg-cylinder',
    label: 'Book Gas Cylinder',
    desc: 'Indane, HP Gas & Bharat Gas',
    group: 'Utilities',
    Icon: Flame,
    defaultAmount: 903,
    defaultUpi: 'gasbook@ptsbi',
    fieldLabel: 'LPG ID / Registered Mobile',
    fieldPlaceholder: '9876543210',
  },
  {
    id: 'piped-gas',
    label: 'Piped Gas (PNG)',
    desc: 'IGL, MGL, Adani & GAIL Gas',
    group: 'Utilities',
    Icon: Flame,
    defaultAmount: 620,
    defaultUpi: 'pnggas@ptaxis',
    fieldLabel: 'BP Number',
    fieldPlaceholder: '4000123456',
  },
  {
    id: 'water-bill',
    label: 'Water Bill',
    desc: 'Municipal Jal Board payments',
    group: 'Utilities',
    Icon: Droplets,
    defaultAmount: 340,
    defaultUpi: 'waterboard@ptsbi',
    fieldLabel: 'K Number / Consumer ID',
    fieldPlaceholder: 'WB-20491',
  },
  {
    id: 'credit-card-bill',
    label: 'Credit Card Bill',
    desc: 'Pay any Visa, Mastercard or RuPay card',
    group: 'Finance & Tax',
    Icon: CreditCard,
    defaultAmount: 4200,
    defaultUpi: 'ccbill@pthdfc',
    fieldLabel: 'Last 4 Digits of Card',
    fieldPlaceholder: '4821',
  },
  {
    id: 'loan-emi-pay',
    label: 'Loan EMI Payment',
    desc: 'Bank & NBFC monthly instalments',
    group: 'Finance & Tax',
    Icon: BadgeIndianRupee,
    defaultAmount: 3500,
    defaultUpi: 'loanemi@pthdfc',
    fieldLabel: 'Loan Account Number',
    fieldPlaceholder: 'LN-882019',
  },
  {
    id: 'education-fees',
    label: 'Education Fees',
    desc: 'School, college & tuition fee review',
    group: 'Finance & Tax',
    Icon: GraduationCap,
    defaultAmount: 2500,
    defaultUpi: 'edufees@ptsbi',
    fieldLabel: 'Roll / Student ID',
    fieldPlaceholder: 'STU-2026-042',
  },
  {
    id: 'municipal-tax',
    label: 'Municipal / Property Tax',
    desc: 'City corporation tax payments',
    group: 'Finance & Tax',
    Icon: Building,
    defaultAmount: 1850,
    defaultUpi: 'munitax@ptyes',
    fieldLabel: 'Property ID / Assessment No.',
    fieldPlaceholder: 'PT-99102',
  },
];

export function AllBillsModal({ onClose, onSelectService }: AllBillsModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BillCategory>('All');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BILL_SERVICES.filter((item) => {
      const catOk = category === 'All' || item.group === category;
      const qOk =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [query, category]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-bills-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 id="all-bills-title" className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white">
              All Recharge &amp; Bill Services
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose any service to review safely before PIN — no electricity default.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close all bill services"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Mobile, DTH, Gas, Water, Broadband, Tax…"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#151C2C] pl-9 pr-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(['All', 'Recharges', 'Utilities', 'Finance & Tax'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer border ${
                  category === cat
                    ? 'bg-[#002E6E] text-white border-[#002E6E]'
                    : 'bg-slate-50 dark:bg-[#151C2C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filtered.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectService({
                    id: item.id,
                    title: item.label,
                    subtitle: `${item.desc} · Sandbox risk & fee review.`,
                    mode: 'payment',
                    defaultAmount: item.defaultAmount,
                    defaultUpi: item.defaultUpi,
                    defaultPayee: item.label,
                    channel: 'P2M',
                    category: 'Recharge & Bills',
                    fieldLabel: item.fieldLabel,
                    fieldPlaceholder: item.fieldPlaceholder,
                  });
                }}
                className="relative flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/80 dark:border-slate-700/80 hover:border-[#00B9F5] transition text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-slate-700 text-[#002E6E] dark:text-[#5ED4FF] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-[#0F172A] dark:text-white truncate">
                      {item.label}
                    </span>
                    {item.tag && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-300 text-[#001B3D] text-[9px] font-extrabold leading-none shrink-0">
                        {item.tag}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="col-span-full text-xs text-slate-500 text-center py-6">
              No matching bill category found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
