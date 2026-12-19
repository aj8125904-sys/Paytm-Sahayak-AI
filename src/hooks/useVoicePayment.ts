import { useCallback, useEffect, useRef, useState } from 'react';
import { apiParseVoiceIntent, createUuidV4, type VoiceIntentResponse } from '../utils/api';
import { onAirGapTearDown, registerRecognition, unregisterRecognition } from '../utils/mediaRegistry';
import { playAssistantTone, speakMultilingual } from '../utils/sound';
import type { Contact } from '../types';

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  [index: number]: { transcript: string };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous?: boolean;
  onresult: ((ev: { results: ArrayLike<SpeechRecognitionResultLike> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function useVoicePayment() {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [intent, setIntent] = useState<VoiceIntentResponse | null>(null);
  const [disambiguationContacts, setDisambiguationContacts] = useState<Contact[] | null>(null);
  const [pendingAmount, setPendingAmount] = useState<number>(10);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);
  const lastTranscriptRef = useRef<string>('');

  useEffect(() => {
    const unsubscribe = onAirGapTearDown(() => {
      recognitionRef.current = null;
      setIsListening(false);
      setIsLoading(false);
    });
    return () => {
      unsubscribe();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        unregisterRecognition(recognitionRef.current);
        recognitionRef.current = null;
      }
    };
  }, []);

  const submitCommand = useCallback(async (rawText: string) => {
    const text = rawText.trim();
    if (!text) {
      setError('Type or speak a command like "Ramu ko 500 bhejo".');
      return null;
    }
    if (isLoading) return null;

    setError(null);
    setNotice(null);
    setIsLoading(true);
    const idempotencyKey = inFlightKeyRef.current || createUuidV4();
    inFlightKeyRef.current = idempotencyKey;

    try {
      const res = await apiParseVoiceIntent(text, idempotencyKey);
      setIntent(res);
      setPendingAmount(res.amount || 10);

      if (res.blocked) {
        void playAssistantTone('warning');
        setNotice('Safety check blocked an untrusted instruction.');
      } else {
        void playAssistantTone('reply');
      }

      if (!res.blocked && res.needsDisambiguation && res.matches.length > 1) {
        setDisambiguationContacts(res.matches);
      } else {
        setDisambiguationContacts(null);
      }

      if (res.replyText) {
        speakMultilingual(res.replyText, res.locale || 'en-IN');
      }
      return res;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process voice command.');
      return null;
    } finally {
      setIsLoading(false);
      inFlightKeyRef.current = null;
    }
  }, [isLoading]);

  const startListening = useCallback(
    (
      lang: 'hi-IN' | 'en-IN' = 'hi-IN',
      opts?: { onTranscript?: (text: string, isFinal: boolean) => void; autoSubmit?: boolean }
    ) => {
      setError(null);
      setNotice(null);

      if (typeof window === 'undefined') return;
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        setNotice('Live mic speech-to-text requires Chrome/Edge on HTTPS (not supported inside some embedded WebViews). Tap a quick suggestion or type below.');
        inputRef.current?.focus();
        return;
      }

      if (isListening && recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
        setIsListening(false);
        return;
      }

      try {
        lastTranscriptRef.current = '';
        const recognition = new SpeechRec();
        recognition.lang = lang;
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;
        recognitionRef.current = recognition;
        registerRecognition(recognition);

        recognition.onresult = (event) => {
          let fullText = '';
          let sawFinal = false;
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res?.[0]?.transcript) {
              fullText += res[0].transcript;
            }
            if (res?.isFinal) sawFinal = true;
          }
          const cleaned = fullText.trim();
          if (cleaned) {
            lastTranscriptRef.current = cleaned;
            setQuery(cleaned);
            opts?.onTranscript?.(cleaned, sawFinal);
            if (sawFinal && opts?.autoSubmit === true) {
              void submitCommand(cleaned);
            }
          }
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          unregisterRecognition(recognition);
          recognitionRef.current = null;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setNotice('Microphone access blocked in browser/app settings. Allow mic permission or tap a quick suggestion below.');
          } else if (event.error === 'no-speech') {
            setNotice('No speech heard — tap mic again and speak closer to your phone.');
          } else if (event.error === 'audio-capture') {
            setNotice('No working microphone found. Type or tap a quick suggestion below.');
          } else if (event.error === 'network') {
            setNotice('Voice-to-text needs an active internet connection.');
          } else {
            setNotice('Could not hear clearly. Tap mic again or type your command.');
          }
          inputRef.current?.focus();
        };

        recognition.onend = () => {
          setIsListening(false);
          unregisterRecognition(recognition);
          recognitionRef.current = null;
          if (lastTranscriptRef.current && opts?.autoSubmit !== true) {
            setNotice('Voice captured — review text & tap Send →');
          }
        };

        setIsListening(true);
        setNotice(lang === 'hi-IN' ? 'Listening (Hindi / Hinglish)… speak now' : 'Listening (English)… speak now');
        recognition.start();
      } catch {
        setIsListening(false);
        setNotice('Voice input could not start on this browser. Type or tap a quick suggestion below.');
        inputRef.current?.focus();
      }
    },
    [isListening, submitCommand]
  );

  const clearIntent = useCallback(() => {
    setIntent(null);
    setDisambiguationContacts(null);
    setError(null);
    setNotice(null);
  }, []);

  return {
    query,
    setQuery,
    isListening,
    isLoading,
    error,
    notice,
    intent,
    disambiguationContacts,
    setDisambiguationContacts,
    pendingAmount,
    inputRef,
    submitCommand,
    startListening,
    clearIntent,
  };
}
