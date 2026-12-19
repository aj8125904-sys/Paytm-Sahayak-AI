import { maskPhone } from './security';

export interface ContactRecord {
  id: string;
  nickname: string;
  displayName: string;
  bankVerifiedName: string;
  upiId: string;
  maskedPhone: string;
  bankName: string;
  isTrusted: boolean;
  category: 'P2P' | 'P2M';
  monthlyVolume?: number;
}

// Strict compliance: zero Paytm Payments Bank (PPBL) or Paytm Wallet/PPI mentions.
// All handles strictly use @ptsbi, @pthdfc, @ptyes, @ptaxis.
export const SEED_CONTACTS: ContactRecord[] = [
  {
    id: 'c-ramu-1',
    nickname: 'Ramu',
    displayName: 'Ramu Kirana Store',
    bankVerifiedName: 'RAMESH CHANDRA GUPTA',
    upiId: 'ramukirana@ptsbi',
    maskedPhone: maskPhone('9811045123'),
    bankName: 'State Bank of India',
    isTrusted: true,
    category: 'P2M',
    monthlyVolume: 85000,
  },
  {
    id: 'c-ramu-2',
    nickname: 'Ramu',
    displayName: 'Ramu Driver',
    bankVerifiedName: 'RAMU PRASAD YADAV',
    upiId: 'ramudriver@pthdfc',
    maskedPhone: maskPhone('9910234890'),
    bankName: 'HDFC Bank',
    isTrusted: true,
    category: 'P2P',
  },
  {
    id: 'c-ramu-3',
    nickname: 'Ramu',
    displayName: 'Ramu Electronics',
    bankVerifiedName: 'RAMU ENTERPRISES PVT LTD',
    upiId: 'ramuelec@ptyes',
    maskedPhone: maskPhone('9711882411'),
    bankName: 'Yes Bank',
    isTrusted: false,
    category: 'P2M',
    monthlyVolume: 420000,
  },
  {
    id: 'c-priya',
    nickname: 'Priya',
    displayName: 'Priya Sharma',
    bankVerifiedName: 'PRIYA SHARMA',
    upiId: 'priyasharma@ptaxis',
    maskedPhone: maskPhone('9820456712'),
    bankName: 'Axis Bank',
    isTrusted: true,
    category: 'P2P',
  },
  {
    id: 'c-arjun',
    nickname: 'Arjun',
    displayName: 'Arjun Verma',
    bankVerifiedName: 'ARJUN VERMA',
    upiId: 'arjunverma@ptsbi',
    maskedPhone: maskPhone('9899123401'),
    bankName: 'State Bank of India',
    isTrusted: true,
    category: 'P2P',
  },
  {
    id: 'c-metro',
    nickname: 'Metro Mart',
    displayName: 'Metro Fresh Mart',
    bankVerifiedName: 'METRO FRESH FOODS LLP',
    upiId: 'metrofresh@pthdfc',
    maskedPhone: maskPhone('9811900201'),
    bankName: 'HDFC Bank',
    isTrusted: true,
    category: 'P2M',
    monthlyVolume: 650000,
  },
  {
    id: 'c-pharmacy',
    nickname: 'Apollo',
    displayName: 'City Care Pharmacy',
    bankVerifiedName: 'CITY CARE MEDICOS',
    upiId: 'citycare@ptaxis',
    maskedPhone: maskPhone('9650112233'),
    bankName: 'Axis Bank',
    isTrusted: true,
    category: 'P2M',
    monthlyVolume: 92000,
  },
  {
    id: 'c-landlord',
    nickname: 'Rajesh',
    displayName: 'Rajesh Kulkarni',
    bankVerifiedName: 'RAJESH V KULKARNI',
    upiId: 'rajeshk@ptyes',
    maskedPhone: maskPhone('9845098761'),
    bankName: 'Yes Bank',
    isTrusted: true,
    category: 'P2P',
  },
];

export interface TransactionRecord {
  id: string;
  utr: string;
  payeeName: string;
  bankVerifiedName: string;
  upiId: string;
  amount: number;
  fee: number;
  totalDebited: number;
  channel: 'P2P' | 'P2M';
  status: 'SUCCESS' | 'PENDING' | 'FLAGGED';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskScore: number;
  category: string;
  note: string;
  timestamp: string;
  direction: 'DEBIT' | 'CREDIT';
}

export const INITIAL_TRANSACTIONS: TransactionRecord[] = [
  {
    id: 'tx-1001',
    utr: '435198204112',
    payeeName: 'Ramu Kirana Store',
    bankVerifiedName: 'RAMESH CHANDRA GUPTA',
    upiId: 'ramukirana@ptsbi',
    amount: 420,
    fee: 0,
    totalDebited: 420,
    channel: 'P2M',
    status: 'SUCCESS',
    riskLevel: 'LOW',
    riskScore: 4,
    category: 'Groceries',
    note: 'Daily milk & bread',
    timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    direction: 'DEBIT',
  },
  {
    id: 'tx-1002',
    utr: '435198204088',
    payeeName: 'Priya Sharma',
    bankVerifiedName: 'PRIYA SHARMA',
    upiId: 'priyasharma@ptaxis',
    amount: 2500,
    fee: 0,
    totalDebited: 2500,
    channel: 'P2P',
    status: 'SUCCESS',
    riskLevel: 'LOW',
    riskScore: 6,
    category: 'Split Bill',
    note: 'Dinner split',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    direction: 'CREDIT',
  },
  {
    id: 'tx-1003',
    utr: '435198203915',
    payeeName: 'Metro Fresh Mart',
    bankVerifiedName: 'METRO FRESH FOODS LLP',
    upiId: 'metrofresh@pthdfc',
    amount: 3250,
    fee: 0,
    totalDebited: 3250,
    channel: 'P2M',
    status: 'SUCCESS',
    riskLevel: 'LOW',
    riskScore: 10,
    category: 'Shopping',
    note: 'Monthly pantry order',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 32).toISOString(),
    direction: 'DEBIT',
  },
  {
    id: 'tx-1004',
    utr: '435198203774',
    payeeName: 'BSES Electricity',
    bankVerifiedName: 'BSES RAJDHANI POWER LTD',
    upiId: 'bsesbill@ptaxis',
    amount: 1840,
    fee: 0,
    totalDebited: 1840,
    channel: 'P2M',
    status: 'SUCCESS',
    riskLevel: 'LOW',
    riskScore: 5,
    category: 'Electricity',
    note: 'Bill payment',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 76).toISOString(),
    direction: 'DEBIT',
  },
];

export interface AnalyticsDayPoint {
  date: string;
  revenue: number;
  txCount: number;
  avgTicket: number;
  isProjection: boolean;
}

export interface AnalyticsDeepPayload {
  days: number;
  currency: 'INR';
  containsPii: false;
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    avgTicketSize: number;
    repeatCustomerSharePct: number;
    peakHourWindow: string;
  };
  dailySeries: AnalyticsDayPoint[];
  categoryBreakdown: Array<{ category: string; amount: number; sharePct: number }>;
  forecastSeries: Array<{ date: string; projectedRevenue: number; isProjection: true }>;
}

export function buildAggregatedAnalytics(days: number): AnalyticsDeepPayload {
  const safeDays = Math.max(7, Math.min(90, Math.floor(days)));
  const dailySeries: AnalyticsDayPoint[] = [];
  let totalRevenue = 0;
  let totalTransactions = 0;

  const baseDate = new Date();
  for (let i = safeDays - 1; i >= 0; i--) {
    const d = new Date(baseDate.getTime() - i * 86400000);
    const weekday = d.getDay();
    const weekendLift = weekday === 0 || weekday === 6 ? 1.28 : 1;
    const wave = Math.sin((i + 2) * 0.45) * 1850 + Math.cos(i * 0.25) * 900;
    const revenue = Math.max(4200, Math.round((11800 + wave) * weekendLift));
    const txCount = Math.max(18, Math.round(revenue / (215 + (i % 5) * 14)));
    const avgTicket = Math.round(revenue / txCount);
    totalRevenue += revenue;
    totalTransactions += txCount;

    dailySeries.push({
      date: d.toISOString().slice(5, 10),
      revenue,
      txCount,
      avgTicket,
      isProjection: false,
    });
  }

  const forecastSeries: Array<{ date: string; projectedRevenue: number; isProjection: true }> = [];
  const trailingAvg = Math.round(
    dailySeries.slice(-7).reduce((acc, p) => acc + p.revenue, 0) / Math.min(7, dailySeries.length)
  );
  for (let f = 1; f <= 7; f++) {
    const fd = new Date(baseDate.getTime() + f * 86400000);
    const weekendBoost = fd.getDay() === 0 || fd.getDay() === 6 ? 1.22 : 1.03;
    forecastSeries.push({
      date: fd.toISOString().slice(5, 10),
      projectedRevenue: Math.round(trailingAvg * weekendBoost * (1 + f * 0.012)),
      isProjection: true,
    });
  }

  const categoryBreakdown = [
    { category: 'UPI QR Walk-in', amount: Math.round(totalRevenue * 0.54), sharePct: 54 },
    { category: 'Repeat Regulars', amount: Math.round(totalRevenue * 0.24), sharePct: 24 },
    { category: 'Home Delivery Links', amount: Math.round(totalRevenue * 0.14), sharePct: 14 },
    { category: 'Voice/Phone Orders', amount: Math.round(totalRevenue * 0.08), sharePct: 8 },
  ];

  return {
    days: safeDays,
    currency: 'INR',
    containsPii: false,
    summary: {
      totalRevenue,
      totalTransactions,
      avgTicketSize: Math.round(totalRevenue / Math.max(1, totalTransactions)),
      repeatCustomerSharePct: 62,
      peakHourWindow: '6:00 PM – 9:00 PM',
    },
    dailySeries,
    categoryBreakdown,
    forecastSeries,
  };
}
