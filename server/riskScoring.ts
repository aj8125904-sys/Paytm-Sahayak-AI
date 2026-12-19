export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface RiskInput {
  amount: number;
  isNewPayee: boolean;
  upiId?: string;
  note?: string;
  bankNameMismatch?: boolean;
  recentTxCountLastHour?: number;
  hourOfDay?: number;
}

export interface RiskResult {
  score: number; // Strictly 0..100
  level: RiskLevel;
  reasonCodes: string[]; // Always non-empty
  explanation: string;
  requiresExtraConfirm: boolean;
}

const HIGH_RISK_KEYWORDS: Array<{ pattern: RegExp; code: string; weight: number; label: string }> = [
  { pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i, code: 'REMOTE_ACCESS_SCAM_KEYWORD', weight: 45, label: 'Remote access app mentioned' },
  { pattern: /\b(collect\s*request|accept\s*collect|approve\s*to\s*receive|pin\s*dal|enter\s*pin\s*to\s*get)\b/i, code: 'COLLECT_REQUEST_TRAP', weight: 35, label: 'Collect request / PIN-to-receive warning' },
  { pattern: /\b(lottery|prize|kbc|lucky\s*draw|jackpot|cashback\s*claim)\b/i, code: 'LOTTERY_PRIZE_SCAM', weight: 35, label: 'Lottery or fake cashback claim' },
  { pattern: /\b(kyc\s*expir|account\s*block|sim\s*block|electricity\s*disconnect|power\s*cut)\b/i, code: 'URGENCY_THREAT_KEYWORD', weight: 30, label: 'Urgency or disconnection threat' },
  { pattern: /\b(apk|mod\s*app|otp\s*share|share\s*otp|customs|digital\s*arrest)\b/i, code: 'FRAUD_COERCION_KEYWORD', weight: 40, label: 'High-risk fraud keyword detected' },
];

const SUSPICIOUS_HANDLE_PATTERNS = /@(ybl|okicici|paytm)?\.(refund|verify|kyc|helpdesk|support)/i;
const VALID_UPI_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;

export function evaluatePaymentRisk(input: RiskInput): RiskResult {
  let rawScore = 0;
  const reasonCodes: string[] = [];
  const explanations: string[] = [];

  const safeAmount = Number.isFinite(input.amount) && input.amount > 0 ? input.amount : 0;
  const combinedText = `${input.note ?? ''} ${input.upiId ?? ''}`.trim();

  // 1. Payee novelty
  if (input.isNewPayee) {
    rawScore += 22;
    reasonCodes.push('NEW_UNVERIFIED_PAYEE');
    explanations.push('First-time transfer to this recipient.');
  }

  // 2. Amount thresholds
  if (safeAmount >= 50000) {
    rawScore += 32;
    reasonCodes.push('VERY_HIGH_VALUE_TX');
    explanations.push(`High transaction value (₹${safeAmount.toLocaleString('en-IN')}).`);
  } else if (safeAmount >= 20000) {
    rawScore += 20;
    reasonCodes.push('HIGH_VALUE_TX');
    explanations.push(`Elevated transaction value (₹${safeAmount.toLocaleString('en-IN')}).`);
  } else if (safeAmount >= 10000 && input.isNewPayee) {
    rawScore += 12;
    reasonCodes.push('NEW_PAYEE_LARGE_AMOUNT');
    explanations.push('Large amount sent to a new contact.');
  }

  // 3. Fraud keyword inspection
  for (const rule of HIGH_RISK_KEYWORDS) {
    if (rule.pattern.test(combinedText)) {
      rawScore += rule.weight;
      reasonCodes.push(rule.code);
      explanations.push(rule.label + '.');
    }
  }

  // 4. Bank-verified name mismatch
  if (input.bankNameMismatch) {
    rawScore += 25;
    reasonCodes.push('BANK_NAME_MISMATCH');
    explanations.push('Display name does not match bank-verified account holder.');
  }

  // 5. UPI handle sanity
  if (input.upiId && !VALID_UPI_PATTERN.test(input.upiId.trim())) {
    rawScore += 18;
    reasonCodes.push('UNUSUAL_UPI_HANDLE');
    explanations.push('UPI ID format appears irregular.');
  } else if (input.upiId && SUSPICIOUS_HANDLE_PATTERNS.test(input.upiId.trim())) {
    rawScore += 30;
    reasonCodes.push('IMPERSONATION_HANDLE_PATTERN');
    explanations.push('UPI ID mimics a helpdesk, refund, or KYC handle.');
  }

  // 6. Velocity check
  if (typeof input.recentTxCountLastHour === 'number' && input.recentTxCountLastHour >= 5) {
    rawScore += 18;
    reasonCodes.push('HIGH_VELOCITY_ACTIVITY');
    explanations.push('Unusually high number of recent transfers this hour.');
  }

  // 7. Off-hours high transfer
  if (typeof input.hourOfDay === 'number' && (input.hourOfDay >= 23 || input.hourOfDay <= 4) && safeAmount >= 10000) {
    rawScore += 10;
    reasonCodes.push('OFF_HOURS_LARGE_TRANSFER');
    explanations.push('Large payment initiated late at night.');
  }

  // Guarantee bounds 0..100
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // Guarantee non-empty reasonCodes
  if (reasonCodes.length === 0) {
    reasonCodes.push(input.isNewPayee ? 'STANDARD_NEW_PAYEE_CHECK' : 'VERIFIED_TRUSTED_PAYEE');
    explanations.push(
      input.isNewPayee
        ? 'No fraud signals found, verify recipient name before proceeding.'
        : 'Recognized recipient and normal payment pattern.'
    );
  }

  const level: RiskLevel = score >= 70 ? 'HIGH' : score >= 35 ? 'MEDIUM' : 'LOW';

  return {
    score,
    level,
    reasonCodes,
    explanation: explanations.join(' '),
    requiresExtraConfirm: level !== 'LOW',
  };
}
