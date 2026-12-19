import { detectLanguage } from './security';

export interface ScamSignal {
  code: string;
  label: string;
  severity: 'low' | 'medium' | 'high';
  detail: string;
}

export interface ScamAnalysisResult {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  language: ReturnType<typeof detectLanguage>;
  signals: ScamSignal[];
  urlsDetected: string[];
  summary: string;
  recommendedActions: string[];
}

const SUSPICIOUS_SHORTENERS = /\b(?:bit\.ly|tinyurl\.com|rb\.gy|t\.ly|cutt\.ly|is\.gd|shorturl\.at|tiny\.cc)\b/i;
const IMPERSONATION_PATTERNS = /\b(?:rbi|npci|sbi|hdfc|icici|axis|paytm|kyc\s*team|electricity\s*board|bescom|msedcl|income\s*tax|customs|police|cbi|fedex|trai)\b/i;
const URGENCY_PATTERNS = /\b(?:immediately|urgent|today\s*only|within\s*\d+\s*(?:min|hour|hr)|last\s*warning|blocked|suspended|deactivated|disconnected|tonight|abhi|turant|aaj\s*hi|band\s*ho\s*jayega|kat\s*jayega)\b/i;
const OTP_PIN_PATTERNS = /\b(?:otp|upi\s*pin|mpin|cvv|card\s*number|atm\s*pin|share\s*code|enter\s*pin\s*to\s*receive|pin\s*daalo|otp\s*batao|code\s*bhejo)\b/i;
const REWARD_PATTERNS = /\b(?:won\s*(?:₹|rs|lottery|prize)|cashback\s*of\s*₹?\d{3,}|claim\s*reward|free\s*gift|lucky\s*draw|jeet\s*gaye|inaam|lottery|refund\s*link|approve\s*collect)\b/i;
const REMOTE_APP_PATTERNS = /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|apk\s*download|install\s*app)\b/i;

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi) || [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;!?)]+$/, ''))));
}

export function analyseScamMessage(message: string): ScamAnalysisResult {
  const clean = message.trim();
  const language = detectLanguage(clean);
  const signals: ScamSignal[] = [];
  let score = 0;

  if (OTP_PIN_PATTERNS.test(clean)) {
    score += 42;
    signals.push({
      code: 'OTP_OR_PIN_REQUEST',
      label: 'Asks for OTP, UPI PIN, or CVV',
      severity: 'high',
      detail: 'No bank, merchant, or refund desk ever asks you to share an OTP or enter your UPI PIN to receive money.',
    });
  }

  if (REMOTE_APP_PATTERNS.test(clean)) {
    score += 45;
    signals.push({
      code: 'REMOTE_ACCESS_APP',
      label: 'Remote-access or APK install prompt',
      severity: 'high',
      detail: 'Scammers use screen-sharing apps or fake APKs to read incoming OTPs and trigger unauthorized transfers.',
    });
  }

  if (URGENCY_PATTERNS.test(clean)) {
    score += 20;
    signals.push({
      code: 'URGENCY_PRESSURE',
      label: 'High-pressure urgency language',
      severity: 'medium',
      detail: 'Threats of account suspension or power disconnection push you to act before verifying.',
    });
  }

  if (REWARD_PATTERNS.test(clean)) {
    score += 22;
    signals.push({
      code: 'FAKE_REWARD_OR_REFUND',
      label: 'Unsolicited reward, lottery, or refund bait',
      severity: 'medium',
      detail: 'Receiving cashback or refunds never requires approving a collect request or tapping an unknown link.',
    });
  }

  if (IMPERSONATION_PATTERNS.test(clean)) {
    score += 14;
    signals.push({
      code: 'BRAND_OR_AUTHORITY_IMPERSONATION',
      label: 'Mentions a bank, regulator, or utility',
      severity: 'medium',
      detail: 'Always cross-check through the official app or printed helpline instead of replying to the sender.',
    });
  }

  const urlsDetected = extractUrls(clean);
  if (urlsDetected.length > 0) {
    let urlFlagged = false;
    for (const url of urlsDetected) {
      if (SUSPICIOUS_SHORTENERS.test(url) || /\.(?:xyz|top|tk|ml|click|zip|shop|info|buzz)\b/i.test(url) || /http:\/\//i.test(url) || /@\w+/.test(url)) {
        urlFlagged = true;
      }
      if (/\b(?:kyc|verify|update|refund|pay|login|secure|bonus)\b/i.test(url)) {
        urlFlagged = true;
      }
    }
    if (urlFlagged) {
      score += 26;
      signals.push({
        code: 'SUSPICIOUS_LINK',
        label: 'Unverified, shortened, or phishing-style URL',
        severity: 'high',
        detail: 'Do not open shortened or HTTP links claiming KYC updates, rewards, or pending bill disconnections.',
      });
    } else {
      score += 8;
      signals.push({
        code: 'EXTERNAL_LINK_PRESENT',
        label: 'Contains an external web link',
        severity: 'low',
        detail: 'Verify the exact domain spelling carefully before signing in or entering payment information.',
      });
    }
  }

  if (/\d{10}/.test(clean) && /(?:call|whatsapp|contact|sampark)\s*(?:now|at|on|kare)/i.test(clean)) {
    score += 12;
    signals.push({
      code: 'UNVERIFIED_CALLBACK_NUMBER',
      label: 'Urges calling an unknown phone number',
      severity: 'medium',
      detail: 'Fraud messages often swap real support numbers with private mobile numbers.',
    });
  }

  const boundedScore = Math.max(0, Math.min(100, score));
  const level: 'LOW' | 'MEDIUM' | 'HIGH' =
    boundedScore >= 60 ? 'HIGH' : boundedScore >= 25 ? 'MEDIUM' : 'LOW';

  if (signals.length === 0) {
    signals.push({
      code: 'NO_OBVIOUS_SCAM_PATTERN',
      label: 'No common fraud patterns detected',
      severity: 'low',
      detail: 'Even clean-looking messages should be verified independently if they request money or sensitive info.',
    });
  }

  let summary = '';
  if (level === 'HIGH') {
    if (language === 'hi') {
      summary = 'उच्च जोखिम: यह संदेश ठगी (फिशिंग/फ्रॉड) जैसा लगता है। किसी लिंक पर क्लिक न करें और OTP या UPI PIN साझा न करें।';
    } else if (language === 'hinglish') {
      summary = 'High Risk: Yeh message scam ya phishing jaisa lag raha hai. Link mat kholo aur kisi ko OTP ya UPI PIN mat batao.';
    } else {
      summary = 'High Risk: This message displays strong digital payment scam indicators. Do not click links, install apps, or share OTP/UPI PIN.';
    }
  } else if (level === 'MEDIUM') {
    if (language === 'hi') {
      summary = 'मध्यम जोखिम: इसमें कुछ संदिग्ध संकेत मिले हैं। कोई भी भुगतान करने से पहले आधिकारिक ऐप पर जांच करें।';
    } else if (language === 'hinglish') {
      summary = 'Medium Risk: Is message mein kuch suspicious signals hain. Action lene se pehle official app ya helpline se verify karein.';
    } else {
      summary = 'Medium Risk: Some warning signals were spotted. Pause and independently verify through the official app or helpline before acting.';
    }
  } else {
    if (language === 'hi') {
      summary = 'कम जोखिम: कोई सामान्य धोखाधड़ी पैटर्न नहीं मिला, फिर भी पैसे भेजने से पहले प्राप्तकर्ता का नाम जांचें।';
    } else if (language === 'hinglish') {
      summary = 'Low Risk: Koi obvious scam pattern nahi mila, phir bhi payment se pehle naam aur UPI ID double-check zaroor karein.';
    } else {
      summary = 'Low Risk: No obvious fraud markers found, though you should always confirm the recipient and amount before paying.';
    }
  }

  const recommendedActions =
    level === 'HIGH'
      ? [
          'Do not reply, call the sender number, or tap any link in the message.',
          'Never enter a UPI PIN to receive a refund, prize, or cashback.',
          'If money was lost or credentials were shared, call 1930 or visit cybercrime.gov.in promptly.',
          'Block and report the sender via your SMS/messaging app.',
        ]
      : level === 'MEDIUM'
        ? [
            'Verify the claim directly inside the official bank or utility app.',
            'Inspect the sender ID and full URL spelling carefully.',
            'Do not rush — legitimate institutions allow time for verification.',
          ]
        : [
            'Confirm the sender identity if you were not expecting this message.',
            'Keep OTPs, UPI PINs, and card CVVs strictly private.',
          ];

  return {
    score: boundedScore,
    level,
    language,
    signals,
    urlsDetected,
    summary,
    recommendedActions,
  };
}

export interface LinkCheckResult {
  url: string;
  valid: boolean;
  hostname: string;
  protocol: string;
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  checks: ScamSignal[];
  recommendation: string;
}

export function checkSuspiciousLink(rawUrl: string): LinkCheckResult {
  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      url: trimmed,
      valid: false,
      hostname: '',
      protocol: '',
      score: 65,
      level: 'HIGH',
      checks: [
        {
          code: 'MALFORMED_URL',
          label: 'Invalid or obfuscated URL structure',
          severity: 'high',
          detail: 'This string does not parse as a standard web address. Avoid opening it.',
        },
      ],
      recommendation: 'Do not open malformed or obscured links.',
    };
  }

  const checks: ScamSignal[] = [];
  let score = 0;

  if (parsed.protocol !== 'https:') {
    score += 25;
    checks.push({
      code: 'INSECURE_HTTP',
      label: 'Uses unencrypted HTTP instead of HTTPS',
      severity: 'high',
      detail: 'Payment and banking pages must always use HTTPS.',
    });
  } else {
    checks.push({
      code: 'HTTPS_PRESENT',
      label: 'Uses HTTPS transport',
      severity: 'low',
      detail: 'HTTPS encrypts traffic, though phishing sites can also use HTTPS — always check the domain.',
    });
  }

  if (SUSPICIOUS_SHORTENERS.test(parsed.hostname)) {
    score += 32;
    checks.push({
      code: 'URL_SHORTENER',
      label: 'Shortened link hides real destination',
      severity: 'high',
      detail: 'Avoid entering credentials or UPI details behind shortened URLs.',
    });
  }

  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(parsed.hostname)) {
    score += 45;
    checks.push({
      code: 'RAW_IP_HOST',
      label: 'Links directly to a raw IP address',
      severity: 'high',
      detail: 'Legitimate banks and merchants do not send raw IP links to customers.',
    });
  }

  if (/\.(?:xyz|top|tk|ml|click|zip|shop|info|buzz|loan|support|vip)$/i.test(parsed.hostname)) {
    score += 28;
    checks.push({
      code: 'HIGH_RISK_TLD',
      label: 'Uncommon domain extension often seen in phishing',
      severity: 'high',
      detail: `Extension in "${parsed.hostname}" is frequently abused for disposable scam pages.`,
    });
  }

  if (parsed.hostname.split('.').length >= 4) {
    score += 18;
    checks.push({
      code: 'EXCESSIVE_SUBDOMAINS',
      label: 'Deep subdomain nesting detected',
      severity: 'medium',
      detail: 'Attackers use subdomains like "sbi.verify.example.com" to disguise the real owner.',
    });
  }

  if (/(?:paytm|sbi|hdfc|icici|axis|rbi|npci|upi)/i.test(parsed.hostname) && !/(?:\.gov\.in|\.nic\.in|sbi\.co\.in|hdfcbank\.com|icicibank\.com|axisbank\.com|paytm\.com|npci\.org\.in|rbi\.org\.in)$/i.test(parsed.hostname)) {
    score += 38;
    checks.push({
      code: 'LOOKALIKE_BRAND_DOMAIN',
      label: 'Possible lookalike financial brand domain',
      severity: 'high',
      detail: `The domain "${parsed.hostname}" references a known brand/authority without matching its official domain.`,
    });
  }

  if (parsed.username || parsed.password || trimmed.includes('@')) {
    score += 25;
    checks.push({
      code: 'AT_SYMBOL_TRICK',
      label: 'Contains "@" symbol credential trick',
      severity: 'high',
      detail: 'Browsers ignore text before "@" in URLs, allowing attackers to hide the true destination.',
    });
  }

  const boundedScore = Math.max(0, Math.min(100, score));
  const level: 'LOW' | 'MEDIUM' | 'HIGH' =
    boundedScore >= 55 ? 'HIGH' : boundedScore >= 25 ? 'MEDIUM' : 'LOW';

  return {
    url: parsed.toString(),
    valid: true,
    hostname: parsed.hostname,
    protocol: parsed.protocol,
    score: boundedScore,
    level,
    checks,
    recommendation:
      level === 'HIGH'
        ? 'Do NOT open or enter credentials on this link. Navigate directly using the official app.'
        : level === 'MEDIUM'
          ? 'Verify the exact domain name and HTTPS certificate before proceeding.'
          : 'No obvious phishing structure detected. Still confirm you recognize the sender before signing in.',
  };
}
