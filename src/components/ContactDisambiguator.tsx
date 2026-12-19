import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import type { Contact } from '../types';

interface ContactDisambiguatorProps {
  contacts: Contact[];
  amount: number;
  queryLabel?: string;
  onSelect: (contact: Contact) => void;
  onClose: () => void;
}

export function ContactDisambiguator({
  contacts,
  amount,
  queryLabel,
  onSelect,
  onClose,
}: ContactDisambiguatorProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disambig-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <h2 id="disambig-title" className="text-lg font-bold text-[#002970]">
              Choose Verified Recipient
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Multiple matches found{queryLabel ? ` for "${queryLabel}"` : ''}. Select who should receive{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                ₹{amount.toLocaleString('en-IN')}
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact selection"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 max-h-[65vh] overflow-y-auto">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => onSelect(contact)}
              className="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-[#00BAF2] hover:bg-sky-50/40 transition-colors cursor-pointer flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900">{contact.displayName}</span>
                  <span className="text-xs text-slate-500 font-medium">
                    · {contact.category}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#002970] mt-1">
                  Bank-verified: {contact.bankVerifiedName}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-1 flex-wrap">
                  <span>{contact.upiId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{contact.maskedPhone}</span>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                {contact.isTrusted ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Trusted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    New Payee
                  </span>
                )}
                <span className="text-[11px] text-slate-500">{contact.bankName}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
