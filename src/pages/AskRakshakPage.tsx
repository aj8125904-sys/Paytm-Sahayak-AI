import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Globe,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  apiAskRakshak,
  apiClearConversations,
  apiDeleteChatMessage,
  apiGetConversations,
} from '../utils/api';
import { cancelSpeech, speakMultilingual } from '../utils/sound';
import { registerRecognition, unregisterRecognition } from '../utils/mediaRegistry';
import type { ConversationThread } from '../types';

const SUGGESTIONS = [
  'NPCI UPI daily limit aur UPI Lite kya hota hai?',
  'IMPS, NEFT aur RTGS mein kya difference hai?',
  'Failed UPI payment mein paisa kat gaya — T+1 refund rule?',
  'Can receiving a refund ever require entering my UPI PIN?',
  'CIBIL credit score 750+ kaise banayein?',
  'What should I do immediately if I shared an OTP?',
];

export function AskRakshakPage() {
  const [thread, setThread] = useState<ConversationThread | null>(null);
  const [input, setInput] = useState('');
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('hi-IN');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [voiceReadyHint, setVoiceReadyHint] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const lastTranscriptRef = useRef<string>('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setMicSupported(Boolean(SpeechRec));
    apiGetConversations()
      .then((list) => {
        if (list.length > 0) setThread(list[0]);
      })
      .catch(() => {});
    return () => {
      cancelSpeech();
      stopMic();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages.length, busy]);

  const stopMic = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      unregisterRecognition(recognitionRef.current);
      recognitionRef.current = null;
    }
    setListening(false);
  };

  // Fixed: do NOT hold a competing getUserMedia stream simultaneously with SpeechRecognition
  // (on Android Chrome that blocks speech recognition completely!)
  const startMic = () => {
    setMicError(null);
    setVoiceReadyHint(false);
    lastTranscriptRef.current = '';
    cancelSpeech();
    setSpeakingId(null);

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError('Voice recognition is not supported in this browser (try Chrome/Edge on HTTPS). Type your question below.');
      return;
    }

    if (listening) {
      stopMic();
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (e: any) => {
        let txt = '';
        for (let i = 0; i < e.results.length; i++) {
          txt += e.results[i][0].transcript;
        }
        const cleaned = txt.trim();
        if (cleaned) {
          lastTranscriptRef.current = cleaned;
          setInput(cleaned);
        }
      };

      rec.onerror = (ev: { error?: string }) => {
        const code = ev?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicError('Microphone permission denied. Enable mic permission in browser settings.');
        } else if (code === 'no-speech') {
          setMicError('No speech detected — tap the mic and speak clearly.');
        } else if (code === 'audio-capture') {
          setMicError('No working microphone found on this device.');
        } else if (code === 'network') {
          setMicError('Voice recognition needs an active internet connection.');
        } else {
          setMicError('Voice capture interrupted. Please tap mic again or type.');
        }
        stopMic();
      };

      rec.onend = () => {
        stopMic();
        if (lastTranscriptRef.current) {
          setVoiceReadyHint(true);
        }
      };

      recognitionRef.current = rec;
      registerRecognition(rec);
      setListening(true);
      rec.start();
    } catch {
      setMicError('Could not start microphone. Please try again or type your question.');
      stopMic();
    }
  };

  const handleSend = async (customText?: string) => {
    const msg = (customText ?? input).trim();
    if (!msg || busy) return;
    stopMic();
    cancelSpeech();
    setSpeakingId(null);
    setMicError(null);
    setVoiceReadyHint(false);
    setInput('');
    setBusy(true);
    try {
      const res = await apiAskRakshak(msg, thread?.id);
      setThread(res.conversation);
    } catch {
      setMicError('Could not send your message. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMsg = async (msgId: string) => {
    if (!thread) return;
    await apiDeleteChatMessage(thread.id, msgId).catch(() => {});
    setThread((prev) => (prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== msgId) } : null));
  };

  const handleClear = async () => {
    cancelSpeech();
    setSpeakingId(null);
    await apiClearConversations().catch(() => {});
    setThread(null);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSpeak = (id: string, text: string, lang?: string) => {
    if (speakingId === id) {
      cancelSpeech();
      setSpeakingId(null);
      return;
    }
    const clean = text.replace(/\*\*/g, '');
    const locale = lang === 'hi' || lang === 'hinglish' ? 'hi-IN' : 'en-IN';
    const ok = speakMultilingual(clean, locale);
    if (ok) setSpeakingId(id);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col min-h-[calc(100dvh-100px)]">
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#62CFFF] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Banking · NPCI · RBI · EN / HI / Hinglish
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
            Ask Rakshak AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Instant answers on UPI limits, Lite/Circle, AutoPay, IMPS/NEFT/RTGS, disputes, KYC, CIBIL & scams.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setVoiceLang((l) => (l === 'hi-IN' ? 'en-IN' : 'hi-IN'))}
            className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101522] text-[#002E6E] dark:text-[#5ED4FF] cursor-pointer"
            title="Switch microphone language"
          >
            <Globe className="w-3.5 h-3.5" />
            {voiceLang === 'hi-IN' ? 'HI / Hinglish' : 'English'}
          </button>
          {thread && thread.messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Chat Feed */}
      <div className="flex-1 rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 overflow-y-auto space-y-4 max-h-[58vh] min-h-[300px]">
        {!thread || thread.messages.length === 0 ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-50 dark:bg-sky-950/50 flex items-center justify-center text-[#002D62] dark:text-[#62CFFF]">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Ask anything about Banking, NPCI & UPI Safety
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Never share real OTPs, UPI PINs, or CVVs in chat.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-2xl mx-auto">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151C2C] hover:border-[#00B9F5] text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          thread.messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] rounded-br-sm'
                    : 'bg-slate-100 dark:bg-[#151C2C] text-slate-900 dark:text-slate-100 rounded-bl-sm border border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text.replace(/\*\*/g, '')}</p>
              </div>
              <div className="flex items-center gap-2.5 mt-1 px-1 text-[10px] text-slate-400">
                <span>{new Date(m.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => handleSpeak(m.id, m.text, m.language)}
                    className="inline-flex items-center gap-0.5 hover:text-[#0066CC] dark:hover:text-[#5ED4FF] cursor-pointer"
                    aria-label={speakingId === m.id ? 'Stop reading' : 'Read aloud'}
                  >
                    {speakingId === m.id ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    <span>{speakingId === m.id ? 'Stop' : 'Listen'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy(m.id, m.text)}
                  className="hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Copy message"
                >
                  {copiedId === m.id ? 'Copied' : <Copy className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteMsg(m.id)}
                  className="hover:text-rose-500 cursor-pointer"
                  aria-label="Delete message"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="w-2 h-2 rounded-full bg-[#00B9F5] animate-ping" />
            Rakshak is answering…
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Listening Banner */}
      {listening && (
        <div className="mt-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-semibold text-[#002D62] dark:text-sky-200">
              Listening ({voiceLang === 'hi-IN' ? 'Hindi / Hinglish' : 'English'})… speak now
            </span>
          </div>
          <button
            type="button"
            onClick={stopMic}
            className="text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            Stop
          </button>
        </div>
      )}

      {micError && (
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-300 font-medium">{micError}</p>
      )}
      {!listening && !micError && voiceReadyHint && input.trim() && (
        <p className="mt-2 text-xs text-[#0072CE] dark:text-[#5ED4FF] font-semibold">
          Review text &amp; tap Send →
        </p>
      )}

      {/* Input Composer (clear space above BottomNav, no overlapping floating pill!) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="mt-3 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={startMic}
          title={micSupported ? `Speak (${voiceLang})` : 'Microphone unavailable — type instead'}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          className={`p-3 rounded-xl border transition cursor-pointer shrink-0 ${
            listening
              ? 'bg-rose-500 border-rose-500 text-white'
              : 'bg-white dark:bg-[#101522] border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151C2C]'
          }`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about UPI limits, NPCI, KYC, CIBIL, scams…"
          className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101522] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
        />

        <button
          type="submit"
          disabled={!input.trim() || busy}
          aria-label="Send message"
          className="p-3 rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
