export type PaymentChannel = 'P2P' | 'P2M';

export interface FeeInput {
  amount: number;
  channel: PaymentChannel;
  merchantMonthlyVolume?: number;
  frameworkLive?: boolean;
}

export interface FeeResult {
  amount: number;
  channel: PaymentChannel;
  fee: number;
  totalPayable: number;
  ratePercent: number;
  capped: boolean;
  frameworkLive: boolean;
  reason: string;
}

export const MDR_RATE = 0.004; // 0.4%
export const MDR_THRESHOLD_AMOUNT = 2000; // ₹2,000
export const MDR_CAP_AMOUNT = 300; // ₹300 max fee
export const MICRO_MERCHANT_LIMIT = 100000; // ₹1,00,000/month

export function isMdrFrameworkLive(): boolean {
  return process.env.MDR_FRAMEWORK_LIVE === 'true';
}

export function calculateMdrFee(input: FeeInput): FeeResult {
  const safeAmount = Number.isFinite(input.amount) && input.amount > 0 ? Math.round(input.amount * 100) / 100 : 0;
  const frameworkLive = typeof input.frameworkLive === 'boolean' ? input.frameworkLive : isMdrFrameworkLive();

  if (safeAmount === 0) {
    return {
      amount: 0,
      channel: input.channel,
      fee: 0,
      totalPayable: 0,
      ratePercent: 0,
      capped: false,
      frameworkLive,
      reason: 'Zero amount — no fee applicable.',
    };
  }

  if (!frameworkLive) {
    return {
      amount: safeAmount,
      channel: input.channel,
      fee: 0,
      totalPayable: safeAmount,
      ratePercent: 0,
      capped: false,
      frameworkLive: false,
      reason: 'Zero MDR active (MDR_FRAMEWORK_LIVE is false).',
    };
  }

  if (input.channel === 'P2P') {
    return {
      amount: safeAmount,
      channel: 'P2P',
      fee: 0,
      totalPayable: safeAmount,
      ratePercent: 0,
      capped: false,
      frameworkLive: true,
      reason: 'Peer-to-peer (P2P) UPI transfers carry zero fee.',
    };
  }

  if (typeof input.merchantMonthlyVolume === 'number' && input.merchantMonthlyVolume <= MICRO_MERCHANT_LIMIT) {
    return {
      amount: safeAmount,
      channel: 'P2M',
      fee: 0,
      totalPayable: safeAmount,
      ratePercent: 0,
      capped: false,
      frameworkLive: true,
      reason: 'Micro-merchant exemption (monthly volume ≤ ₹1,00,000).',
    };
  }

  if (safeAmount <= MDR_THRESHOLD_AMOUNT) {
    return {
      amount: safeAmount,
      channel: 'P2M',
      fee: 0,
      totalPayable: safeAmount,
      ratePercent: 0,
      capped: false,
      frameworkLive: true,
      reason: 'P2M transactions up to ₹2,000 carry zero fee.',
    };
  }

  const rawFee = Math.round(safeAmount * MDR_RATE * 100) / 100;
  const capped = rawFee > MDR_CAP_AMOUNT;
  const fee = capped ? MDR_CAP_AMOUNT : rawFee;

  return {
    amount: safeAmount,
    channel: 'P2M',
    fee,
    totalPayable: Math.round((safeAmount + fee) * 100) / 100,
    ratePercent: capped ? Math.round((fee / safeAmount) * 10000) / 100 : 0.4,
    capped,
    frameworkLive: true,
    reason: capped
      ? `0.4% P2M MDR capped at ₹${MDR_CAP_AMOUNT} max fee.`
      : '0.4% P2M MDR applied on transaction above ₹2,000.',
  };
}
