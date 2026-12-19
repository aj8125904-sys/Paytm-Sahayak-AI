// Exact integer paise arithmetic to avoid floating-point drift in payment calculations.

export const MAX_SINGLE_TX_PAISE = 100_000_000; // ₹10,00,000 cap for sandbox practice

export function parseStrictRupeeInput(input: string | number): {
  ok: boolean;
  paise?: number;
  error?: string;
} {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return { ok: false, error: 'Amount must be a finite number.' };
    if (input <= 0) return { ok: false, error: 'Amount must be greater than ₹0.' };
    const paise = Math.round(input * 100);
    if (Math.abs(input * 100 - paise) > 1e-6) {
      return { ok: false, error: 'Amount supports at most 2 decimal places (paise).' };
    }
    if (paise > MAX_SINGLE_TX_PAISE) {
      return { ok: false, error: 'Amount exceeds the ₹10,00,000 practice limit.' };
    }
    return { ok: true, paise };
  }

  const trimmed = String(input ?? '').trim().replace(/,/g, '').replace(/^₹\s*/, '');
  if (!trimmed) return { ok: false, error: 'Enter an amount.' };
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    return { ok: false, error: 'Enter a valid positive amount with up to 2 decimals.' };
  }

  const [wholePart, fracPart = ''] = trimmed.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const whole = Number(wholePart);
  const frac = Number(paddedFrac);
  if (!Number.isSafeInteger(whole)) {
    return { ok: false, error: 'Amount is too large.' };
  }
  const paise = whole * 100 + frac;
  if (paise <= 0) return { ok: false, error: 'Amount must be greater than ₹0.' };
  if (paise > MAX_SINGLE_TX_PAISE) {
    return { ok: false, error: 'Amount exceeds the ₹10,00,000 practice limit.' };
  }
  return { ok: true, paise };
}

export function rupeesToPaise(rupees: number): number {
  const res = parseStrictRupeeInput(rupees);
  if (!res.ok || res.paise === undefined) {
    throw new Error(res.error || 'Invalid rupee amount');
  }
  return res.paise;
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINRFromPaise(paise: number): string {
  const rupees = paiseToRupees(paise);
  const hasPaise = Math.round(paise) % 100 !== 0;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export interface SplitShare {
  participant: number;
  label: string;
  paise: number;
  rupees: number;
  formatted: string;
}

export function splitBillPaise(totalPaise: number, participants: string[] | number): {
  ok: boolean;
  error?: string;
  totalPaise: number;
  shares: SplitShare[];
  remainderPaise: number;
} {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    return { ok: false, error: 'Total amount must be greater than ₹0.', totalPaise: 0, shares: [], remainderPaise: 0 };
  }

  const labels = Array.isArray(participants)
    ? participants.map((s, i) => s.trim() || `Person ${i + 1}`)
    : Array.from({ length: Math.floor(participants) }, (_, i) => `Person ${i + 1}`);

  if (labels.length < 2 || labels.length > 50) {
    return { ok: false, error: 'Split count must be between 2 and 50 people.', totalPaise, shares: [], remainderPaise: 0 };
  }

  const baseShare = Math.floor(totalPaise / labels.length);
  const remainder = totalPaise - baseShare * labels.length;

  const shares: SplitShare[] = labels.map((label, idx) => {
    const sharePaise = baseShare + (idx < remainder ? 1 : 0);
    return {
      participant: idx + 1,
      label,
      paise: sharePaise,
      rupees: paiseToRupees(sharePaise),
      formatted: formatINRFromPaise(sharePaise),
    };
  });

  return {
    ok: true,
    totalPaise,
    shares,
    remainderPaise: remainder,
  };
}
