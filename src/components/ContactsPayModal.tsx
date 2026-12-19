import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookUser,
  CheckCircle2,
  FileUp,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { apiGetContacts } from '../utils/api';
import { parseContactImportFile, type ParsedDeviceContact } from '../utils/vcardParser';
import type { Contact, PendingPayment } from '../types';

interface ContactsPayModalProps {
  onClose: () => void;
  onSelectContact: (payment: PendingPayment) => void;
}

const STORAGE_KEY = 'paytm_sahayak_saved_device_contacts_v1';
const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000];

function loadSavedContacts(): ParsedDeviceContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveContacts(list: ParsedDeviceContact[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {
    // ignore storage quota errors
  }
}

export function ContactsPayModal({ onClose, onSelectContact }: ContactsPayModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [amount, setAmount] = useState(500);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deviceContacts, setDeviceContacts] = useState<ParsedDeviceContact[]>(() => loadSavedContacts());
  const [loading, setLoading] = useState(true);
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const supportsDevicePicker =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as unknown as { contacts?: { select?: unknown } }).contacts?.select === 'function';

  useEffect(() => {
    let alive = true;
    apiGetContacts()
      .then((list) => {
        if (alive) setContacts(list);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const mergeDeviceContacts = (incoming: ParsedDeviceContact[]) => {
    setDeviceContacts((prev) => {
      const seen = new Set(prev.map((c) => c.phone));
      const merged = [...incoming.filter((m) => !seen.has(m.phone)), ...prev];
      saveContacts(merged);
      return merged;
    });
  };

  const handleImportDeviceContacts = async () => {
    setPickerNotice(null);
    if (!supportsDevicePicker) {
      setPickerNotice(
        'Direct Android Contact Picker needs top-level Chrome/Edge HTTPS. Tap "Import .vcf / .csv" to load exported phone contacts privately on-device, or "+ Add" below!'
      );
      return;
    }

    try {
      const nav = navigator as unknown as {
        contacts: {
          select: (
            props: string[],
            opts?: { multiple?: boolean }
          ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
        };
      };
      const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
      if (!picked || picked.length === 0) {
        setPickerNotice('No contact selected.');
        return;
      }

      const mapped: ParsedDeviceContact[] = [];
      for (const item of picked) {
        const rawName = (item.name?.[0] || '').trim();
        const rawTel = (item.tel?.[0] || '').replace(/\D/g, '').slice(-10);
        if (rawTel.length === 10) {
          mapped.push({
            name: rawName || `Mobile +91 ••••••${rawTel.slice(-4)}`,
            phone: rawTel,
            upiHandle: `${rawTel}@ptsbi`,
          });
        }
      }

      if (mapped.length === 0) {
        setPickerNotice('Selected contacts did not have a valid 10-digit Indian mobile number.');
        return;
      }

      mergeDeviceContacts(mapped);
      setPickerNotice(`Imported & saved ${mapped.length} real contact${mapped.length > 1 ? 's' : ''} privately on your device.`);
    } catch {
      setPickerNotice('Contact picker was blocked by WebView/iframe. Use "Import .vcf / .csv" or "+ Add" below.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPickerNotice(null);
    try {
      const text = await file.text();
      const parsed = parseContactImportFile(file.name, text);
      if (parsed.length === 0) {
        setPickerNotice('No valid 10-digit mobile numbers found in this file. Export contacts as .vcf or .csv.');
        return;
      }
      mergeDeviceContacts(parsed);
      setPickerNotice(`Imported ${parsed.length} real contact${parsed.length > 1 ? 's' : ''} from ${file.name} (kept locally on your device).`);
    } catch {
      setPickerNotice('Could not read contact file. Please select a valid .vcf or .csv file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddManualContact = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = newPhone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setPickerNotice('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const cleanName = newName.trim() || `Mobile +91 ••••••${digits.slice(-4)}`;
    mergeDeviceContacts([{ name: cleanName, phone: digits, upiHandle: `${digits}@ptsbi` }]);
    setNewName('');
    setNewPhone('');
    setShowAddForm(false);
    setPickerNotice(`Saved ${cleanName} to your device contacts.`);
  };

  const handleRemoveDeviceContact = (phone: string) => {
    setDeviceContacts((prev) => {
      const next = prev.filter((c) => c.phone !== phone);
      saveContacts(next);
      return next;
    });
  };

  const filteredPartner = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.bankVerifiedName.toLowerCase().includes(q) ||
        c.upiId.toLowerCase().includes(q)
    );
  }, [contacts, query]);

  const filteredDevice = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return deviceContacts;
    return deviceContacts.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.upiHandle.includes(q)
    );
  }, [deviceContacts, query]);

  const startPayment = (opts: {
    name: string;
    bankVerifiedName: string;
    upiId: string;
    channel: 'P2P' | 'P2M';
    isTrusted: boolean;
    note: string;
  }) => {
    const cleanAmt = Math.max(1, Math.min(100000, Math.round(amount || 1)));
    const isRisky = !opts.isTrusted && cleanAmt >= 10000;
    onClose();
    onSelectContact({
      id: `contact-${Date.now()}`,
      payeeName: opts.name,
      bankVerifiedName: opts.bankVerifiedName,
      upiId: opts.upiId,
      amount: cleanAmt,
      channel: opts.channel,
      category: 'Pay Contacts',
      note: opts.note,
      isNewPayee: !opts.isTrusted,
      risk: {
        score: opts.isTrusted ? 8 : isRisky ? 48 : 22,
        level: isRisky ? 'MEDIUM' : 'LOW',
        reasonCodes: opts.isTrusted ? ['TRUSTED_CONTACT'] : ['DEVICE_CONTACT_UNVERIFIED'],
        explanation: opts.isTrusted
          ? 'Saved partner contact verified — review amount and bank name before entering PIN.'
          : 'Double-check recipient mobile number & bank-verified name before authorizing.',
        requiresExtraConfirm: isRisky,
      },
      fee: {
        amount: cleanAmt,
        channel: opts.channel,
        fee: 0,
        totalPayable: cleanAmt,
        ratePercent: 0,
        capped: false,
        frameworkLive: false,
        reason: 'P2P / low-value UPI transfer carries ₹0 MDR fee.',
      },
      matchExplanation: `Selected ${opts.name} (${opts.upiId}) from Pay Contacts.`,
      source: 'voice',
    });
  };

  const rawDigits = query.replace(/\D/g, '');
  const canPayDirectNumber = /^\d{10}$/.test(rawDigits);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contacts-pay-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 id="contacts-pay-title" className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white flex items-center gap-2">
              <BookUser className="w-5 h-5 text-[#0072CE] dark:text-[#5ED4FF]" />
              Pay Contacts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Import real contacts directly from your phone — kept 100% private on-device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pay contacts"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept=".vcf,text/vcard,.csv,text/csv"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, UPI ID or 10-digit mobile"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#151C2C] pl-9 pr-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>

          {/* 3 real ways to import device contacts */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => void handleImportDeviceContacts()}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              Phone Picker
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5 shrink-0" />
              Import .vcf/.csv
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-100 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 text-[#002E6E] dark:text-[#5ED4FF] text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              Add Contact
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddManualContact} className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-700 p-2.5 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contact Name"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101d] px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit Mobile"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101d] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-1.5 rounded-lg bg-[#0072CE] text-white text-xs font-bold cursor-pointer"
              >
                Save Contact Locally
              </button>
            </form>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">Amount ₹</span>
            <input
              type="number"
              min={1}
              max={100000}
              value={amount}
              onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 0))}
              className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] px-2 py-1.5 text-xs font-mono font-bold tabular-nums text-[#002E6E] dark:text-[#5ED4FF]"
            />
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {QUICK_AMOUNTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAmount(a)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold shrink-0 cursor-pointer border ${
                    amount === a
                      ? 'bg-[#002E6E] text-white border-[#002E6E]'
                      : 'bg-slate-50 dark:bg-[#151C2C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  ₹{a}
                </button>
              ))}
            </div>
          </div>

          {pickerNotice && (
            <p className="text-[11px] text-[#002E6E] dark:text-[#5ED4FF] bg-sky-50 dark:bg-sky-950/40 rounded-lg px-3 py-2 leading-snug">
              {pickerNotice}
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {canPayDirectNumber && (
            <button
              type="button"
              onClick={() =>
                startPayment({
                  name: `Mobile +91 ${rawDigits.slice(0, 5)} ${rawDigits.slice(5)}`,
                  bankVerifiedName: `MOBILE USER ${rawDigits.slice(-4)}`,
                  upiId: `${rawDigits}@ptsbi`,
                  channel: 'P2P',
                  isTrusted: false,
                  note: `Direct mobile pay to ${rawDigits}`,
                })
              }
              className="w-full p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#0072CE] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#002E6E] dark:text-white truncate">
                    Pay +91 {rawDigits}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {rawDigits}@ptsbi
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0072CE] dark:text-[#5ED4FF] shrink-0" />
            </button>
          )}

          {filteredDevice.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                Your Device Contacts ({filteredDevice.length})
              </div>
              {filteredDevice.map((dc) => (
                <div
                  key={dc.phone}
                  className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/50 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      startPayment({
                        name: dc.name,
                        bankVerifiedName: dc.name.toUpperCase(),
                        upiId: dc.upiHandle,
                        channel: 'P2P',
                        isTrusted: false,
                        note: `Pay device contact ${dc.name}`,
                      })
                    }
                    className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {dc.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{dc.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {dc.upiHandle}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-mono font-bold text-[#002E6E] dark:text-[#5ED4FF]">
                      ₹{amount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDeviceContact(dc.phone)}
                      aria-label={`Remove ${dc.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Saved &amp; Partner Contacts
              </span>
              <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                Verified Handles
              </span>
            </div>

            {loading ? (
              <p className="text-xs text-slate-500 py-4 text-center">Loading contacts…</p>
            ) : filteredPartner.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <UserPlus className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No matching contact. Import .vcf/.csv, add a contact, or type a 10-digit mobile number.
                </p>
              </div>
            ) : (
              filteredPartner.map((c) => {
                const initials = c.displayName
                  .split(/\s+/)
                  .map((p) => p[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join('')
                  .toUpperCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      startPayment({
                        name: c.displayName,
                        bankVerifiedName: c.bankVerifiedName,
                        upiId: c.upiId,
                        channel: c.category,
                        isTrusted: c.isTrusted,
                        note: `Pay ${c.displayName} via Contacts`,
                      })
                    }
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-left hover:border-[#00B9F5] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#002E6E] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {initials || 'CT'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1 truncate">
                          <span className="truncate">{c.displayName}</span>
                          {c.isTrusted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {c.upiId}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#0072CE] dark:text-[#5ED4FF] shrink-0">
                      ₹{amount} →
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
