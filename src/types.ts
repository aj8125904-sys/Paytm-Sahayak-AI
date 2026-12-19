export type AppRoute =
  | '/'
  | '/intro'
  | '/auth'
  | '/scan'
  | '/secure-pin'
  | '/ask'
  | '/safety'
  | '/overview'
  | '/activity'
  | '/travel'
  | '/business'
  | '/business/analyst'
  | '/disputes'
  | '/privacy'
  | '/passbook'
  | '/pitch';

export interface AuthUser {
  id: string;
  name: string;
  maskedPhone: string;
  upiHandle: string;
  role: 'customer' | 'merchant';
  createdAt: string;
  authProvider?: 'firebase-google' | 'mobile-otp-preview';
}

export interface Contact {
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

export interface FeeBreakdown {
  amount: number;
  channel: 'P2P' | 'P2M';
  fee: number;
  totalPayable: number;
  ratePercent: number;
  capped: boolean;
  frameworkLive: boolean;
  reason: string;
}

export interface RiskAssessment {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  reasonCodes: string[];
  explanation: string;
  requiresExtraConfirm: boolean;
}

export interface PendingPayment {
  id: string;
  payeeName: string;
  bankVerifiedName: string;
  upiId: string;
  amount: number;
  channel: 'P2P' | 'P2M';
  category: string;
  note: string;
  isNewPayee: boolean;
  risk: RiskAssessment;
  fee: FeeBreakdown;
  matchExplanation: string;
  ttsText?: string;
  ttsLocale?: string;
  source: 'voice' | 'scan' | 'quick-pay' | 'bill' | 'travel' | 'manual';
}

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

export interface GroundedSource {
  title: string;
  url: string;
}

export interface DestinationWeather {
  city: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  condition: string;
  updatedAt: string;
}

export interface TravelOptionCard {
  id: string;
  operator: string;
  code: string;
  serviceType: string;
  estimatedDuration: string;
  fareBandInr: string;
  availabilityNote: string;
  portalLabel: string;
  portalUrl: string;
}

export interface TravelRouteMeta {
  originCity: string;
  destinationCity: string;
  distanceKm: number | null;
  estimatedDuration: string;
}

export interface TravelSearchResponse {
  ok: boolean;
  mode: 'flight' | 'bus' | 'train' | 'hotel';
  from: string;
  to: string;
  date: string;
  passengers: number;
  summary: string;
  sources: GroundedSource[];
  provider: 'gemini-google-search' | 'official-portals' | 'offline-unavailable';
  note: string;
  isPracticeBookingOnly: boolean;
  syncedAt: string;
  originWeather?: DestinationWeather | null;
  destinationWeather?: DestinationWeather | null;
  routeMeta?: TravelRouteMeta | null;
  options?: TravelOptionCard[];
}

export interface ScamSignal {
  code: string;
  label: string;
  severity: 'low' | 'medium' | 'high';
  detail: string;
}

export interface ScamAnalysisResponse {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  language: string;
  signals: ScamSignal[];
  urlsDetected: string[];
  summary: string;
  aiInsight: string;
  recommendedActions: string[];
  injectionBlocked: boolean;
  provider: string;
}

export interface LinkCheckResponse {
  url: string;
  valid: boolean;
  hostname: string;
  protocol: string;
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  checks: ScamSignal[];
  recommendation: string;
}

export interface ActivityEntry {
  id: string;
  userId: string;
  category: string;
  title: string;
  summary: string;
  status: 'safe' | 'warning' | 'high_risk' | 'info' | 'completed';
  riskScore?: number;
  timestamp: string;
}

export interface OverviewResponse {
  isDemo: boolean;
  isFresh: boolean;
  metrics: {
    safetyChecksCompleted: number;
    riskFlagsDetected: number;
    qrChecksCompleted: number;
    scamMessagesAnalysed: number;
    suspiciousLinksChecked: number;
    savedDocumentsCount: number;
    activeRemindersCount: number;
    learningStatus: string;
    learningScorePercent: number;
    achievementsCount: number;
    practiceTransactionsCount: number;
  };
  riskBreakdown: Array<{ name: string; value: number; color: string }>;
  dailyTrend: Array<{ label: string; checks: number; flags: number }>;
  categoryBreakdown: Array<{ name: string; count: number }>;
  achievements: Array<{ id: string; title: string; unlockedAt: string }>;
  recentActivity: ActivityEntry[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language?: string;
  provider?: string;
  timestamp: string;
}

export interface ConversationThread {
  id: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  kind: 'safety' | 'reminder' | 'system';
  timestamp: string;
}

export interface ConsentLedgerItem {
  id: string;
  key: string;
  label: string;
  granted: boolean;
  updatedAt: string;
}
