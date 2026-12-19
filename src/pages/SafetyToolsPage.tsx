import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  Link2,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  apiAnalyseScamMessage,
  apiCheckLink,
  apiCompleteQuiz,
  apiSplitBill,
} from '../utils/api';
import type { LinkCheckResponse, ScamAnalysisResponse } from '../types';

const SAMPLE_SCAMS = [
  {
    label: 'Fake KYC SMS',
    text: 'URGENT: Your bank KYC is suspended today. Click http://bit.ly/kyc-verify-now and share OTP within 15 minutes or account will be blocked.',
  },
  {
    label: 'Hinglish Lottery',
    text: 'Badhai ho! Aap ₹25,000 cashback jeet gaye hain. Prize lene ke liye AnyDesk download karein aur UPI PIN daalo turant.',
  },
  {
    label: 'Safe Example',
    text: 'Reminder: Monthly milk bill of ₹1,200 due on Friday. You can pay via your saved verified contact.',
  },
];

const QUIZ_QUESTIONS = [
  {
    id: 'q1-pin-receive',
    question: 'A buyer sends you a QR code and says: "Scan this and enter your UPI PIN to receive ₹2,500 refund." What should you do?',
    options: [
      'Enter PIN only once to claim the refund',
      'Decline immediately — UPI PIN is NEVER required to receive money',
      'Share the screenshot on WhatsApp first',
    ],
    correct: 1,
    explanation: 'Entering a UPI PIN always authorizes a DEBIT (money leaving your account), never receiving a refund or prize.',
  },
  {
    id: 'q2-kyc-sms',
    question: 'You receive an SMS warning your electricity will be cut tonight unless you tap a shortened link and call a private mobile number.',
    options: [
      'Call the number immediately',
      'Verify your bill only inside the official utility app or printed bill helpline',
      'Forward the OTP they ask for',
    ],
    correct: 1,
    explanation: 'Urgency threats paired with shortened URLs and private callback numbers are classic impersonation scams.',
  },
  {
    id: 'q3-remote-app',
    question: 'A "support agent" asks you to install AnyDesk or TeamViewer to fix a failed payment.',
    options: [
      'Refuse and hang up immediately',
      'Install it briefly for 2 minutes',
      'Give them screen access only while opening SMS',
    ],
    correct: 0,
    explanation: 'Remote-access apps let fraudsters view your screen, steal incoming OTPs, and take over banking apps.',
  },
  {
    id: 'q4-bank-name',
    question: 'Before pressing Pay on a merchant QR standee, what is the strongest check?',
    options: [
      'The sticker color matches a popular app',
      'Confirming the bank-verified recipient name shown on your screen',
      'Paying ₹100 first to an unknown number',
    ],
    correct: 1,
    explanation: 'Physical QR stickers can be tampered with or swapped. Always match the live bank-verified name on screen.',
  },
  {
    id: 'q5-helpline',
    question: 'If money is stolen through an unauthorized digital payment scam in India, which official helpline should you report to immediately?',
    options: [
      'Random recovery numbers on social media',
      'National Cyber Crime Helpline 1930 / cybercrime.gov.in',
      'No reporting is possible',
    ],
    correct: 1,
    explanation: 'Report promptly via your bank and National Cyber Crime Helpline 1930 (cybercrime.gov.in).',
  },
];

export function SafetyToolsPage() {
  const [tab, setTab] = useState<'message' | 'link' | 'split' | 'quiz'>('message');

  // Message analyser state
  const [msgText, setMsgText] = useState('');
  const [msgBusy, setMsgBusy] = useState(false);
  const [msgResult, setMsgResult] = useState<ScamAnalysisResponse | null>(null);
  const [msgErr, setMsgErr] = useState<string | null>(null);

  // Link checker state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkResult, setLinkResult] = useState<LinkCheckResponse | null>(null);
  const [linkErr, setLinkErr] = useState<string | null>(null);

  // Split bill state
  const [billAmt, setBillAmt] = useState('1000');
  const [billPeople, setBillPeople] = useState(3);
  const [splitRes, setSplitRes] = useState<Awaited<ReturnType<typeof apiSplitBill>> | null>(null);
  const [splitErr, setSplitErr] = useState<string | null>(null);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  const runMessageCheck = async (overrideText?: string) => {
    const q = (overrideText ?? msgText).trim();
    if (!q) return;
    setMsgErr(null);
    setMsgBusy(true);
    try {
      const res = await apiAnalyseScamMessage(q);
      setMsgResult(res);
    } catch (e) {
      setMsgErr(e instanceof Error ? e.message : 'Unable to analyse message.');
    } finally {
      setMsgBusy(false);
    }
  };

  const runLinkCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) return;
    setLinkErr(null);
    setLinkBusy(true);
    try {
      const res = await apiCheckLink(linkUrl.trim());
      setLinkResult(res);
    } catch (err) {
      setLinkErr(err instanceof Error ? err.message : 'Unable to check link.');
    } finally {
      setLinkBusy(false);
    }
  };

  const runSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSplitErr(null);
    try {
      const res = await apiSplitBill(billAmt, billPeople);
      setSplitRes(res);
    } catch (err) {
      setSplitErr(err instanceof Error ? err.message : 'Invalid split input.');
    }
  };

  const submitQuiz = async () => {
    let correctCount = 0;
    for (const q of QUIZ_QUESTIONS) {
      if (answers[q.id] === q.correct) correctCount += 1;
    }
    const pct = Math.round((correctCount / QUIZ_QUESTIONS.length) * 100);
    setQuizScore(pct);
    setQuizSubmitted(true);
    await apiCompleteQuiz(pct, QUIZ_QUESTIONS.map((q) => q.id)).catch(() => {});
  };

  const badgeClass = (level: 'LOW' | 'MEDIUM' | 'HIGH') =>
    level === 'HIGH'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
      : level === 'MEDIUM'
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#62CFFF] mb-1">
          Deterministic Safety Suite
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
          Safety & Verification Tools
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Analyse suspicious messages, inspect links, split bills to the exact paise, and test your scam-spotting reflexes.
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'message' as const, label: 'Scam Message', Icon: MessageSquareWarning },
          { id: 'link' as const, label: 'Link Checker', Icon: Link2 },
          { id: 'split' as const, label: 'Split Bills', Icon: Users },
          { id: 'quiz' as const, label: 'Safety Quiz', Icon: GraduationCap },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
              tab === id
                ? 'bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] border-transparent'
                : 'bg-white dark:bg-[#101522] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Scam Message Analyser */}
      {tab === 'message' && (
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SCAMS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setMsgText(s.text);
                  runMessageCheck(s.text);
                }}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-sky-100 dark:hover:bg-sky-950/50 cursor-pointer"
              >
                Try: {s.label}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            placeholder="Paste any suspicious SMS, WhatsApp forward, or payment message (English, Hindi, or Hinglish)…"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#151C2C] p-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
          />

          {msgErr && <p className="text-xs text-rose-600 font-medium">{msgErr}</p>}

          <button
            type="button"
            disabled={msgBusy || msgText.trim().length < 4}
            onClick={() => runMessageCheck()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] disabled:opacity-50 font-bold px-5 py-2.5 text-sm cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            {msgBusy ? 'Analysing…' : 'Analyse Risk'}
          </button>

          {msgResult && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border ${badgeClass(msgResult.level)}`}>
                  {msgResult.level === 'HIGH' ? <AlertTriangle className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  {msgResult.level} RISK · {msgResult.score}/100
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Engine: {msgResult.provider}
                </span>
              </div>

              <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                {msgResult.aiInsight || msgResult.summary}
              </p>

              <div className="space-y-2">
                {msgResult.signals.map((sig) => (
                  <div key={sig.code} className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/70 dark:border-slate-800 p-3">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{sig.label}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{sig.detail}</p>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs font-bold text-[#002D62] dark:text-[#62CFFF] mb-1.5">Recommended Actions</div>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-5">
                  {msgResult.recommendedActions.map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Suspicious Link Checker */}
      {tab === 'link' && (
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <form onSubmit={runLinkCheck} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="Paste link, e.g. http://bit.ly/free-kyc-update or sbi.verify.xyz"
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#151C2C] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
            <button
              type="submit"
              disabled={linkBusy || !linkUrl.trim()}
              className="rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] disabled:opacity-50 font-bold px-5 py-2.5 text-sm cursor-pointer shrink-0"
            >
              {linkBusy ? 'Inspecting…' : 'Inspect URL'}
            </button>
          </form>

          {linkErr && <p className="text-xs text-rose-600 font-medium">{linkErr}</p>}

          {linkResult && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${badgeClass(linkResult.level)}`}>
                  {linkResult.level} RISK · {linkResult.score}/100
                </span>
                {linkResult.hostname && (
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    Host: {linkResult.hostname}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{linkResult.recommendation}</p>
              <div className="space-y-2">
                {linkResult.checks.map((c) => (
                  <div key={c.code} className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/70 dark:border-slate-800 p-3">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{c.label}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{c.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Exact Paise Split Bills */}
      {tab === 'split' && (
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Uses exact integer paise math so ₹1,000 split 3 ways adds up to ₹1,000.00 with zero rounding drift.
          </p>
          <form onSubmit={runSplit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Total Bill (₹)</label>
              <input
                type="text"
                inputMode="decimal"
                value={billAmt}
                onChange={(e) => setBillAmt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">People (2–50)</label>
              <input
                type="number"
                min={2}
                max={50}
                value={billPeople}
                onChange={(e) => setBillPeople(Math.max(2, Math.min(50, Number(e.target.value) || 2)))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] font-bold py-2.5 px-4 text-sm cursor-pointer"
            >
              Calculate Exact Split
            </button>
          </form>

          {splitErr && <p className="text-xs text-rose-600 font-medium">{splitErr}</p>}

          {splitRes && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>Total: {splitRes.totalFormatted}</span>
                <span>Remainder distributed: {splitRes.remainderPaise} paise</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {splitRes.shares.map((s) => (
                  <div key={s.participant} className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{s.label}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#002D62] dark:text-[#62CFFF]">
                      {s.formatted}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Scam Awareness Quiz */}
      {tab === 'quiz' && (
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-sm">
          {quizSubmitted && (
            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                <div>
                  <div className="font-display font-bold text-base text-[#002D62] dark:text-white">
                    Quiz Complete — {quizScore}%
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your real learning progress has been saved to your Overview.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setQuizSubmitted(false);
                }}
                className="text-xs font-bold text-[#0066CC] dark:text-[#62CFFF] cursor-pointer"
              >
                Retake
              </button>
            </div>
          )}

          {QUIZ_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {idx + 1}. {q.question}
              </div>
              <div className="space-y-1.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = answers[q.id] === optIdx;
                  const isCorrect = quizSubmitted && optIdx === q.correct;
                  const isWrong = quizSubmitted && chosen && optIdx !== q.correct;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={quizSubmitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`w-full text-left text-xs p-3 rounded-xl border transition cursor-pointer ${
                        isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : isWrong
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-200'
                            : chosen
                              ? 'bg-sky-50 dark:bg-sky-950/40 border-[#0066CC] dark:border-[#62CFFF] text-[#002D62] dark:text-white font-semibold'
                              : 'bg-slate-50 dark:bg-[#151C2C] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizSubmitted && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">{q.explanation}</p>
              )}
            </div>
          ))}

          {!quizSubmitted && (
            <button
              type="button"
              disabled={Object.keys(answers).length < QUIZ_QUESTIONS.length}
              onClick={submitQuiz}
              className="rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] disabled:opacity-40 font-bold px-6 py-3 text-sm cursor-pointer"
            >
              Submit Safety Quiz
            </button>
          )}
        </div>
      )}
    </div>
  );
}
