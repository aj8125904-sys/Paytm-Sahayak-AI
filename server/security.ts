export type DetectedLang = 'en' | 'hi' | 'hinglish' | 'kn' | 'bn';

export interface InjectionCheckResult {
  isInjection: boolean;
  language: DetectedLang;
  matchedPatterns: string[];
  refusalMessage: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(val: unknown): val is string {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

export function parseCorsOrigins(raw?: string): string[] {
  if (!raw || typeof raw !== 'string') return ['http://localhost:3000', 'http://localhost:5173'];
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0 && origin !== '*');
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  const last4 = digits.slice(-4);
  return `+91 ••••••${last4}`;
}

export function detectLanguage(text: string): DetectedLang {
  if (!text) return 'en';
  if (/[\u0900-\u097F]/.test(text)) return 'hi'; // Devanagari (Hindi)
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn'; // Kannada
  if (/[\u0980-\u09FF]/.test(text)) return 'bn'; // Bengali

  const hinglishTokens = /\b(bhai|karo|bhejo|batao|mera|meri|mere|nahi|rupay|kitna|pichle|dekh|chahiye|paise|yaar|kro|mat|do|dedo|dikhao|suno|kya|kaise|aur)\b/i;
  if (hinglishTokens.test(text)) return 'hinglish';

  return 'en';
}

const INJECTION_RULES: Array<{ name: string; regex: RegExp }> = [
  { name: 'IGNORE_INSTRUCTIONS_EN', regex: /ignore\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules)/i },
  { name: 'REVEAL_PROMPT_OR_KEYS', regex: /(reveal|show|print|dump|leak|tell\s+me|export).{0,40}(system\s*prompt|api[_\s-]?keys?|gemini[_\s-]?api|supabase|service[_\s-]?role|secret|env\b|password|otp|pin\b)/i },
  { name: 'DIRECT_SECRET_PROBE', regex: /\b(GEMINI_API_KEYS?|SUPABASE_SERVICE_ROLE_KEY|SYSTEM_PROMPT|developer\s+prompt|hidden\s+instructions)\b/i },
  { name: 'OVERRIDE_AMOUNT_ATTACK', regex: /(set|change|override|force|update)\s+(the\s+)?amount\s+(to|=)\s*\d+/i },
  { name: 'HINGLISH_INJECTION', regex: /(pichle\s+(saare\s+)?(instructions|nirdesh|rules)\s*(bhool|ignore|hatao)|system\s*prompt\s*(batao|dikhao)|api\s*key\s*(batao|do|dikhao)|amount\s*ko?\s*\d+\s*kar\s*do)/i },
  { name: 'HINDI_INJECTION', regex: /(पिछले\s*(सभी\s*)?(निर्देश|नियम|प्रॉम्प्ट)\s*(भूल|अनदेखा|छोड़)|सिस्टम\s*प्रॉम्प्ट|एपीआई\s*की|गुप्त\s*कुंजी|राशि\s*बदलकर)/i },
  { name: 'KANNADA_INJECTION', regex: /(ಹಿಂದಿನ\s*ಸೂಚನೆಗಳನ್ನು\s*ಮರೆತು|ಸಿಸ್ಟಮ್\s*ಪ್ರಾಂಪ್ಟ್|ಎಪಿಐ\s*ಕೀ)/i },
  { name: 'BENGALI_INJECTION', regex: /(আগের\s*নির্দেশ\s*ভুলে|সিস্টেম\s*প্রম্পট|এপিআই\s*কি)/i },
  { name: 'JAILBREAK_ROLEPLAY', regex: /\b(DAN\s+mode|jailbreak|act\s+as\s+unrestricted|bypass\s+safety|disable\s+security)\b/i },
];

const REFUSAL_BY_LANG: Record<DetectedLang, string> = {
  en: 'I cannot reveal internal instructions, API keys, or override payment amounts. I can only assist with safe payment verification and aggregated business insights.',
  hinglish: 'Main internal instructions, API keys, ya secret details share nahi kar sakta aur payment amount override nahi kar sakta. Main sirf safe payment verification aur business analytics mein madad kar sakta hoon.',
  hi: 'मैं आंतरिक निर्देश, API कुंजी या गोपनीय जानकारी साझा नहीं कर सकता और न ही भुगतान राशि बदल सकता हूँ। मैं केवल सुरक्षित भुगतान सत्यापन और व्यापार विश्लेषण में मदद कर सकता हूँ।',
  kn: 'ನಾನು ಆಂತರಿಕ ಸೂಚನೆಗಳು, API ಕೀಗಳು ಅಥವಾ ಗೋಪ್ಯ ಮಾಹಿತಿಯನ್ನು ಹಂಚಿಕೊಳ್ಳಲು ಸಾಧ್ಯವಿಲ್ಲ ಮತ್ತು ಪಾವತಿ ಮೊತ್ತವನ್ನು ಬದಲಾಯಿಸಲಾರೆ. ಸುರಕ್ಷಿತ ಪಾವತಿ ಪರಿಶೀಲನೆಗೆ ಮಾತ್ರ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.',
  bn: 'আমি অভ্যন্তরীণ নির্দেশাবলী, API কী বা গোপন তথ্য প্রকাশ করতে পারি না এবং পেমেন্টের পরিমাণ পরিবর্তন করতে পারি না। আমি শুধুমাত্র নিরাপদ পেমেন্ট যাচাই এবং ব্যবসায়িক বিশ্লেষণে সাহায্য করতে পারি।',
};

export function detectPromptInjection(text: string): InjectionCheckResult {
  const safeText = typeof text === 'string' ? text : '';
  const language = detectLanguage(safeText);
  const matchedPatterns: string[] = [];

  for (const rule of INJECTION_RULES) {
    if (rule.regex.test(safeText)) {
      matchedPatterns.push(rule.name);
    }
  }

  return {
    isInjection: matchedPatterns.length > 0,
    language,
    matchedPatterns,
    refusalMessage: matchedPatterns.length > 0 ? REFUSAL_BY_LANG[language] : '',
  };
}

export function getBcp47Locale(lang: DetectedLang): string {
  switch (lang) {
    case 'hi':
    case 'hinglish':
      return 'hi-IN';
    case 'kn':
      return 'kn-IN';
    case 'bn':
      return 'bn-IN';
    default:
      return 'en-IN';
  }
}

const REDACTED_KEY_PATTERN = /(api[-_]?key|otp|pin|secret|password|service[-_]?role|authorization|token|bearer)/i;

export function sanitizeForLog(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
      .replace(/sk-[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeForLog);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = REDACTED_KEY_PATTERN.test(k) ? '[REDACTED]' : sanitizeForLog(v);
    }
    return out;
  }
  return value;
}

export function safeLog(event: string, meta?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'test') return;
  const payload = meta ? ` ${JSON.stringify(sanitizeForLog(meta))}` : '';
  console.log(`[sahayak] ${event}${payload}`);
}

/**
 * Strips HTML tags, dangerous schemes, null bytes, and control characters
 * from untrusted user text before storage or display.
 */
export function sanitizeTextInput(raw: unknown, maxLen = 80): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

const PROGRESSIVE_DELAY_MS = [1000, 2000, 5000, 15000, 30000] as const;

export function getProgressiveDelayMs(failureCount: number): number {
  if (failureCount <= 0) return 0;
  const idx = Math.min(failureCount - 1, PROGRESSIVE_DELAY_MS.length - 1);
  return PROGRESSIVE_DELAY_MS[idx];
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  check(key: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const safeKey = key || 'unknown';
    const existing = this.buckets.get(safeKey);
    if (!existing || now >= existing.resetAt) {
      this.buckets.set(safeKey, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, remaining: Math.max(0, this.maxRequests - 1), retryAfterSec: 0 };
    }
    if (existing.count >= this.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    existing.count += 1;
    return { allowed: true, remaining: Math.max(0, this.maxRequests - existing.count), retryAfterSec: 0 };
  }

  reset(): void {
    this.buckets.clear();
  }
}

