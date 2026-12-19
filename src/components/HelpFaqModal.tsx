import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageSquare,
  PhoneCall,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

interface HelpFaqModalProps {
  onClose: () => void;
  onOpenAskAi: () => void;
}

const FAQS: Array<{ q: string; a: string; tag: string }> = [
  {
    tag: 'Security',
    q: 'Why is the OTP hidden inside the app instead of shown directly?',
    a: 'For privacy and anti-phishing safety, Paytm Sahayak AI never displays plaintext OTP codes inside the web screen or offers auto-fill. Your 6-digit code stays masked (••••••) until you tap "Send to WhatsApp" or "Open in SMS App" to deliver it to your registered number. For silent carrier SMS without tapping send, a live provider (Firebase Phone Auth / Twilio / MSG91) must be connected.',
  },
  {
    tag: 'Air-Gap PIN',
    q: 'What does Air-Gapped /secure-pin mean?',
    a: 'Whenever you enter the /secure-pin screen, the app immediately severs every active microphone stream, camera feed, and text-to-speech playback. SecurePinPage never imports AI clients, voice hooks, or logs your PIN.',
  },
  {
    tag: 'UPI Safety',
    q: 'Do I ever need to enter my UPI PIN to receive money or cashback?',
    a: 'No! NEVER enter your UPI PIN to receive money, claim a refund, win a lottery, or accept cashback. Your PIN is ONLY required when money is leaving your bank account.',
  },
  {
    tag: 'UPI Limits',
    q: 'What are the daily UPI transaction limits in India?',
    a: 'Standard NPCI UPI limit is ₹1,00,000 per day (up to 20 transactions depending on bank). For verified education, hospitals, IPO, and tax payments, limits go up to ₹5,00,000 per day. New users typically have a ₹5,000 limit for the first 24 hours.',
  },
  {
    tag: 'Fraud Help',
    q: 'What should I do if I get scammed or lose money to a fake QR/link?',
    a: 'Immediately call India’s National Cyber Crime Helpline at 1930 (24×7), report online at cybercrime.gov.in, freeze your bank UPI/card from your bank app, and generate an evidence pack inside Disputes → Evidence Pack.',
  },
  {
    tag: 'Gold & Silver',
    q: 'Are the Gold & Silver prices real-time?',
    a: 'Yes! International spot rates (XAU/XAG) and live USD-to-INR exchange rates are synced automatically and converted to INR per gram, showing both base spot price and India’s 3% GST-inclusive estimate. Practice savings checkout does not debit real money.',
  },
  {
    tag: 'Travel Sync',
    q: 'How does real-time Travel search work?',
    a: 'Destination weather is synced live from Open-Meteo (temperature, humidity, wind, conditions) alongside official booking portals (Paytm Travel, Google Flights, Skyscanner, ixigo, IRCTC, ConfirmTkt, redBus, Booking.com). Final ticketing always happens on official portals.',
  },
  {
    tag: 'Disputes',
    q: 'Money was debited but merchant didn’t receive it. What happens next?',
    a: 'Under NPCI T+1 auto-reversal guidelines, failed UPI debits are generally auto-reversed within 1–2 working days (up to 5 days for some banks). Save the 12-digit UTR number from Passbook and raise a dispute if not refunded.',
  },
  {
    tag: 'Credit Score',
    q: 'Does the Credit Score tool affect my real CIBIL score?',
    a: 'No! It is an educational simulator with zero bureau inquiry or hard pull. Keep credit utilization below 30% and pay bills on time to maintain a strong 750+ score.',
  },
];

export function HelpFaqModal({ onClose, onOpenAskAi }: HelpFaqModalProps) {
  const [query, setQuery] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-faq-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 id="help-faq-title" className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#0072CE] dark:text-[#5ED4FF]" />
              Important FAQs &amp; Help
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              UPI safety rules, OTP privacy, live rates, travel sync &amp; 1930 cybercrime helpline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FAQs"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenIndex(0);
              }}
              placeholder="Search FAQs (OTP, PIN, 1930, Gold, Travel, Limits…)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#151C2C] pl-9 pr-3 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>

          <a
            href="tel:1930"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200 font-bold"
          >
            <span className="inline-flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Cyber Fraud Emergency? Call 1930 (24×7)
            </span>
            <span className="font-mono text-[11px] underline">Dial Now</span>
          </a>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">No matching FAQs found.</p>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151C2C] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="inline-block text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-[#002E6E] dark:text-[#5ED4FF] mb-1">
                        {item.tag}
                      </span>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white leading-snug">
                        {item.q}
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-3.5 pb-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/60 dark:border-slate-800 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#101522] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Still have a question?
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAskAi();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white text-xs font-bold cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ask Rakshak AI
          </button>
        </div>
      </div>
    </div>
  );
}
