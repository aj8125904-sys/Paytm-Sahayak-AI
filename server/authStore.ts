import crypto from 'crypto';
import { getProgressiveDelayMs, maskPhone, safeLog, sanitizeTextInput } from './security';

export interface AuthUser {
  id: string;
  name: string;
  maskedPhone: string;
  upiHandle: string;
  role: 'customer' | 'merchant';
  createdAt: string;
}

interface StoredUser extends AuthUser {
  phoneHash: string;
}

interface OtpChallenge {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  mode: 'register' | 'signin';
  pendingName?: string;
}

interface LockoutState {
  consecutiveFailures: number;
  lockedUntil: number;
  captchaRequired: boolean;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const CAPTCHA_THRESHOLD = 3;
const OTP_TTL_MS = 5 * 60 * 1000;
const GENERIC_SEND_MESSAGE = 'If this number is eligible, a 6-digit verification code has been issued.';
const GENERIC_VERIFY_ERROR = 'Verification failed. Please check the code or request a new one.';

const serverPepper = process.env.AUTH_PEPPER || crypto.randomBytes(32).toString('hex');
const DUMMY_OTP_HASH = hashValue('otp:dummy:000000');

const usersByPhoneHash = new Map<string, StoredUser>();
const otpByPhoneHash = new Map<string, OtpChallenge>();
const lockoutsByPhoneHash = new Map<string, LockoutState>();
const sessionsByToken = new Map<string, SessionRecord>();
const otpDeliveryByToken = new Map<string, { phone: string; code: string; expiresAt: number }>();

function hashValue(val: string): string {
  return crypto.createHmac('sha256', serverPepper).update(val).digest('hex');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeIndianPhone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  const trimmed = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(trimmed)) return null;
  return trimmed;
}

function getLockoutState(pHash: string, now: number): LockoutState {
  const existing = lockoutsByPhoneHash.get(pHash);
  if (!existing) {
    return { consecutiveFailures: 0, lockedUntil: 0, captchaRequired: false };
  }
  if (existing.lockedUntil > 0 && now >= existing.lockedUntil) {
    lockoutsByPhoneHash.delete(pHash);
    return { consecutiveFailures: 0, lockedUntil: 0, captchaRequired: false };
  }
  return existing;
}

function recordFailure(pHash: string, now: number): LockoutState {
  const current = getLockoutState(pHash, now);
  const consecutiveFailures = current.consecutiveFailures + 1;
  const next: LockoutState = {
    consecutiveFailures,
    captchaRequired: consecutiveFailures >= CAPTCHA_THRESHOLD,
    lockedUntil: consecutiveFailures >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0,
  };
  lockoutsByPhoneHash.set(pHash, next);
  return next;
}

function isLiveSmsConfigured(): boolean {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
}

// Seed one demo account so Sign In works immediately too (+91 9876543210)
const demoPhoneHash = hashValue('phone:9876543210');
usersByPhoneHash.set(demoPhoneHash, {
  id: 'u-demo-1',
  phoneHash: demoPhoneHash,
  name: 'Hemant Jha',
  maskedPhone: maskPhone('9876543210'),
  upiHandle: 'hemant.sahayak@ptsbi',
  role: 'merchant',
  createdAt: '2026-01-15T08:00:00.000Z',
});

export function requestSmsOtp(opts: {
  phone: string;
  mode: 'register' | 'signin';
  name?: string;
  now?: number;
}): {
  ok: boolean;
  error?: string;
  maskedPhone?: string;
  expiresInSec?: number;
  message?: string;
  smsPreview?: string;
  deliveryToken?: string;
} {
  const now = opts.now ?? Date.now();
  const normalized = normalizeIndianPhone(opts.phone);
  if (!normalized) {
    return { ok: false, error: 'Invalid mobile number or request details.' };
  }

  let cleanName: string | undefined;
  if (opts.mode === 'register') {
    cleanName = sanitizeTextInput(opts.name ?? '', 60);
    if (cleanName.length < 2) {
      return { ok: false, error: 'Invalid mobile number or request details.' };
    }
  }

  const pHash = hashValue(`phone:${normalized}`);
  const existing = usersByPhoneHash.get(pHash);
  const lockout = getLockoutState(pHash, now);
  const masked = maskPhone(normalized);

  // Equalize cryptographic work across eligible, ineligible, and locked paths
  const code = String(crypto.randomInt(100000, 1000000));
  const candidateOtpHash = hashValue(`otp:${normalized}:${code}`);

  const locked = lockout.lockedUntil > now;
  const eligible =
    !locked && ((opts.mode === 'register' && !existing) || (opts.mode === 'signin' && Boolean(existing)));

  if (!eligible) {
    // Perform dummy compare to keep response timing consistent
    timingSafeEqualHex(candidateOtpHash, DUMMY_OTP_HASH);
    safeLog('sms_otp_suppressed', { mode: opts.mode, maskedPhone: masked });
    return {
      ok: true,
      maskedPhone: masked,
      expiresInSec: OTP_TTL_MS / 1000,
      message: GENERIC_SEND_MESSAGE,
    };
  }

  otpByPhoneHash.set(pHash, {
    otpHash: candidateOtpHash,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    mode: opts.mode,
    pendingName: cleanName,
  });

  // Clean up expired delivery tokens opportunistically
  for (const [k, v] of otpDeliveryByToken.entries()) {
    if (now > v.expiresAt) otpDeliveryByToken.delete(k);
  }

  let deliveryToken: string | undefined;
  if (!isLiveSmsConfigured()) {
    deliveryToken = crypto.randomBytes(24).toString('hex');
    otpDeliveryByToken.set(deliveryToken, {
      phone: normalized,
      code,
      expiresAt: now + OTP_TTL_MS,
    });
  }

  // Never log raw OTP or raw phone number
  safeLog('sms_otp_dispatched', { mode: opts.mode, maskedPhone: masked });

  return {
    ok: true,
    maskedPhone: masked,
    expiresInSec: OTP_TTL_MS / 1000,
    message: GENERIC_SEND_MESSAGE,
    // deliveryToken powers server-side 302 redirect to WhatsApp/SMS so OTP never touches browser JSON/DOM
    ...(deliveryToken ? { deliveryToken, smsPreview: code } : {}),
  };
}

export function resolveOtpDeliveryPayload(
  channel: 'whatsapp' | 'sms',
  deliveryToken: string,
  now = Date.now()
): { launchUrl: string; message: string } | null {
  if (!deliveryToken || typeof deliveryToken !== 'string') return null;
  const entry = otpDeliveryByToken.get(deliveryToken.trim());
  if (!entry || now > entry.expiresAt) {
    if (entry) otpDeliveryByToken.delete(deliveryToken.trim());
    return null;
  }
  const message = `Your Paytm Sahayak AI verification code is: ${entry.code} (valid 5 min). Do NOT share this code with anyone.`;
  const launchUrl =
    channel === 'whatsapp'
      ? `https://wa.me/91${entry.phone}?text=${encodeURIComponent(message)}`
      : `sms:+91${entry.phone}?body=${encodeURIComponent(message)}`;
  return { launchUrl, message };
}

export function resolveOtpNativeUrls(
  deliveryToken: string,
  now = Date.now()
): { whatsappNativeUrl: string; whatsappWebUrl: string; smsUrl: string } | null {
  if (!deliveryToken || typeof deliveryToken !== 'string') return null;
  const entry = otpDeliveryByToken.get(deliveryToken.trim());
  if (!entry || now > entry.expiresAt) {
    if (entry) otpDeliveryByToken.delete(deliveryToken.trim());
    return null;
  }
  const message = `Your Paytm Sahayak AI verification code is: ${entry.code} (valid 5 min). Do NOT share this code with anyone.`;
  const encoded = encodeURIComponent(message);
  return {
    whatsappNativeUrl: `whatsapp://send?phone=91${entry.phone}&text=${encoded}`,
    whatsappWebUrl: `https://wa.me/91${entry.phone}?text=${encoded}`,
    smsUrl: `sms:+91${entry.phone}?body=${encoded}`,
  };
}

export function resolveOtpDeliveryRedirect(
  channel: 'whatsapp' | 'sms',
  deliveryToken: string,
  now = Date.now()
): string | null {
  return resolveOtpDeliveryPayload(channel, deliveryToken, now)?.launchUrl ?? null;
}

export function verifySmsOtp(opts: {
  phone: string;
  otp: string;
  mode: 'register' | 'signin';
  now?: number;
}): {
  ok: boolean;
  error?: string;
  token?: string;
  user?: AuthUser;
  delayMs?: number;
  captchaRequired?: boolean;
} {
  const now = opts.now ?? Date.now();
  const normalized = normalizeIndianPhone(opts.phone);
  const cleanOtp = typeof opts.otp === 'string' ? opts.otp.trim() : '';

  if (!normalized || !/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, error: GENERIC_VERIFY_ERROR, delayMs: 0 };
  }

  const pHash = hashValue(`phone:${normalized}`);
  const lockout = getLockoutState(pHash, now);
  const candidateHash = hashValue(`otp:${normalized}:${cleanOtp}`);

  if (lockout.lockedUntil > now) {
    timingSafeEqualHex(candidateHash, DUMMY_OTP_HASH);
    safeLog('sms_otp_verify_blocked', { maskedPhone: maskPhone(normalized) });
    return {
      ok: false,
      error: GENERIC_VERIFY_ERROR,
      delayMs: getProgressiveDelayMs(lockout.consecutiveFailures),
      captchaRequired: true,
    };
  }

  const challenge = otpByPhoneHash.get(pHash);
  if (!challenge || now > challenge.expiresAt || challenge.attempts >= MAX_FAILED_ATTEMPTS) {
    if (challenge && (now > challenge.expiresAt || challenge.attempts >= MAX_FAILED_ATTEMPTS)) {
      otpByPhoneHash.delete(pHash);
    }
    timingSafeEqualHex(candidateHash, DUMMY_OTP_HASH);
    const updated = recordFailure(pHash, now);
    return {
      ok: false,
      error: GENERIC_VERIFY_ERROR,
      delayMs: getProgressiveDelayMs(updated.consecutiveFailures),
      captchaRequired: updated.captchaRequired,
    };
  }

  challenge.attempts += 1;
  if (!timingSafeEqualHex(candidateHash, challenge.otpHash)) {
    if (challenge.attempts >= MAX_FAILED_ATTEMPTS) {
      otpByPhoneHash.delete(pHash);
    }
    const updated = recordFailure(pHash, now);
    return {
      ok: false,
      error: GENERIC_VERIFY_ERROR,
      delayMs: getProgressiveDelayMs(updated.consecutiveFailures),
      captchaRequired: updated.captchaRequired,
    };
  }

  otpByPhoneHash.delete(pHash);
  lockoutsByPhoneHash.delete(pHash);

  let user = usersByPhoneHash.get(pHash);
  if (challenge.mode === 'register' || !user) {
    const cleanName = sanitizeTextInput(challenge.pendingName || 'Sahayak User', 60) || 'Sahayak User';
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'user';
    user = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      phoneHash: pHash,
      name: cleanName,
      maskedPhone: maskPhone(normalized),
      upiHandle: `${slug}.${normalized.slice(-4)}@ptsbi`,
      role: 'merchant',
      createdAt: new Date(now).toISOString(),
    };
    usersByPhoneHash.set(pHash, user);
  }

  const token = crypto.randomBytes(32).toString('hex');
  sessionsByToken.set(hashValue(`sess:${token}`), {
    userId: user.id,
    expiresAt: now + 24 * 60 * 60 * 1000,
  });

  safeLog('sms_otp_verified', { userId: user.id, maskedPhone: user.maskedPhone });

  const { phoneHash: _ignored, ...publicUser } = user;
  return { ok: true, token, user: publicUser };
}

export function getUserByToken(token?: string): AuthUser | null {
  if (!token) return null;
  const sHash = hashValue(`sess:${token.trim()}`);
  const session = sessionsByToken.get(sHash);
  if (!session || Date.now() > session.expiresAt) {
    if (session) sessionsByToken.delete(sHash);
    return null;
  }
  for (const user of usersByPhoneHash.values()) {
    if (user.id === session.userId) {
      const { phoneHash: _ignored, ...publicUser } = user;
      return publicUser;
    }
  }
  return null;
}

export function revokeToken(token?: string): void {
  if (!token) return;
  sessionsByToken.delete(hashValue(`sess:${token.trim()}`));
}

export function getLockoutStatusForTest(phone: string, now = Date.now()): LockoutState | null {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return null;
  return getLockoutState(hashValue(`phone:${normalized}`), now);
}

export function clearLockoutForTest(phone: string): void {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return;
  const pHash = hashValue(`phone:${normalized}`);
  lockoutsByPhoneHash.delete(pHash);
  otpByPhoneHash.delete(pHash);
}

