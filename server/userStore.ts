import crypto from 'crypto';
import type { ReminderRecord } from './app';
import type { TransactionRecord } from './data';
import { INITIAL_TRANSACTIONS } from './data';

export type ActivityCategory =
  | 'qr_check'
  | 'message_check'
  | 'link_check'
  | 'payment_review'
  | 'document_scan'
  | 'ask_rakshak'
  | 'travel_search'
  | 'reminder'
  | 'bill_split'
  | 'quiz'
  | 'dispute'
  | 'auth';

export interface ActivityEntry {
  id: string;
  userId: string;
  category: ActivityCategory;
  title: string;
  summary: string;
  status: 'safe' | 'warning' | 'high_risk' | 'info' | 'completed';
  riskScore?: number;
  metadata?: Record<string, string | number | boolean | null>;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language?: string;
  provider?: string;
  saved?: boolean;
  timestamp: string;
}

export interface ConversationThread {
  id: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ConsentLedgerItem {
  id: string;
  key: string;
  label: string;
  granted: boolean;
  updatedAt: string;
}

export interface LearningProgress {
  completedQuizIds: string[];
  bestScorePercent: number;
  totalAttempts: number;
  lastCompletedAt: string | null;
}

export interface SavedDocument {
  id: string;
  fileName: string;
  upiId: string;
  amount: number | null;
  tamperWarning: string | null;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  kind: 'safety' | 'reminder' | 'system';
  timestamp: string;
}

export interface UserPrivacyState {
  dpdpAnalyticsConsent: boolean;
  voiceProcessingConsent: boolean;
  fraudAlertNotifications: boolean;
  marketingOffersConsent: boolean;
  updatedAt: string;
}

export interface DisputeRecord {
  id: string;
  referenceId: string;
  utr: string;
  amount: number;
  payeeName: string;
  reason: string;
  status: 'EVIDENCE_READY' | 'SUBMITTED_DEMO';
  createdAt: string;
  evidenceSummary: string;
}

export interface UserWorkspace {
  userId: string;
  isDemo: boolean;
  safetyChecksCount: number;
  riskFlagsCount: number;
  qrChecksCount: number;
  messageChecksCount: number;
  linkChecksCount: number;
  reminders: ReminderRecord[];
  transactions: TransactionRecord[];
  disputes: DisputeRecord[];
  savedDocuments: SavedDocument[];
  activity: ActivityEntry[];
  conversations: ConversationThread[];
  notifications: NotificationItem[];
  privacy: UserPrivacyState;
  consentLedger: ConsentLedgerItem[];
  learning: LearningProgress;
  achievements: Array<{ id: string; title: string; unlockedAt: string }>;
}

const DEMO_USER_ID = 'demo-sandbox';
const workspaces = new Map<string, UserWorkspace>();

function nowIso(): string {
  return new Date().toISOString();
}

function createFreshWorkspace(userId: string, isDemo: boolean): UserWorkspace {
  const ts = nowIso();
  if (isDemo) {
    return {
      userId,
      isDemo: true,
      safetyChecksCount: 14,
      riskFlagsCount: 3,
      qrChecksCount: 6,
      messageChecksCount: 5,
      linkChecksCount: 3,
      reminders: [
        {
          id: 'rem-demo-1',
          title: 'Electricity Bill Safety Check',
          dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
          amount: 1840,
          category: 'Utility',
          createdAt: ts,
        },
        {
          id: 'rem-demo-2',
          title: 'Dairy Supplier Weekly Settlement',
          dueDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
          amount: 14500,
          category: 'Supplier',
          createdAt: ts,
        },
      ],
      transactions: [...INITIAL_TRANSACTIONS],
      disputes: [],
      savedDocuments: [
        {
          id: 'doc-demo-1',
          fileName: 'sample-kirana-invoice.txt',
          upiId: 'sahayakstore@ptsbi',
          amount: 2450,
          tamperWarning: null,
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
      ],
      activity: [
        {
          id: 'act-demo-1',
          userId,
          category: 'message_check',
          title: 'Analysed KYC suspension SMS',
          summary: 'Flagged high risk (82/100) — shortened link + urgency language.',
          status: 'high_risk',
          riskScore: 82,
          timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        },
        {
          id: 'act-demo-2',
          userId,
          category: 'qr_check',
          title: 'Verified Kirana Store QR',
          summary: 'Matched verified bank handle sahayakstore@ptsbi.',
          status: 'safe',
          riskScore: 8,
          timestamp: new Date(Date.now() - 3600000 * 22).toISOString(),
        },
        {
          id: 'act-demo-3',
          userId,
          category: 'link_check',
          title: 'Checked cashback redirect link',
          summary: 'Shortened URL detected — advised not to open.',
          status: 'warning',
          riskScore: 54,
          timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          id: 'act-demo-4',
          userId,
          category: 'travel_search',
          title: 'Checked DEL → BOM flights',
          summary: 'Viewed live fare estimates and source citations.',
          status: 'info',
          timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
        },
      ],
      conversations: [
        {
          id: 'conv-demo-1',
          userId,
          title: 'UPI Safety Tips (Sample)',
          updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
          messages: [
            {
              id: 'msg-demo-1',
              role: 'assistant',
              text: 'Namaste! Main Rakshak AI hoon. Koi suspicious SMS, QR, ya payment decision verify karna ho to English, Hindi ya Hinglish mein pooch sakte hain.',
              language: 'hinglish',
              provider: 'system',
              timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
            },
          ],
        },
      ],
      notifications: [
        {
          id: 'notif-demo-1',
          title: 'Demo Sandbox Active',
          body: 'Sample activity is shown for exploration. Register an account to start with your own clean workspace.',
          read: false,
          kind: 'system',
          timestamp: ts,
        },
        {
          id: 'notif-demo-2',
          title: 'Safety Reminder',
          body: 'Never enter your UPI PIN to receive money or refunds.',
          read: false,
          kind: 'safety',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
        },
      ],
      privacy: {
        dpdpAnalyticsConsent: true,
        voiceProcessingConsent: false,
        fraudAlertNotifications: true,
        marketingOffersConsent: false,
        updatedAt: ts,
      },
      consentLedger: [
        { id: 'csl-demo-1', key: 'essential_security', label: 'Essential Security & Sandbox Telemetry', granted: true, updatedAt: ts },
        { id: 'csl-demo-2', key: 'dpdp_analytics', label: 'DPDP Personal Safety Analytics', granted: true, updatedAt: ts },
      ],
      learning: {
        completedQuizIds: ['q1-pin-receive', 'q2-kyc-sms'],
        bestScorePercent: 80,
        totalAttempts: 1,
        lastCompletedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      achievements: [
        { id: 'ach-first-check', title: 'First Safety Check', unlockedAt: new Date(Date.now() - 86400000 * 3).toISOString() },
      ],
    };
  }

  // Strictly EMPTY starting workspace for any newly registered or signed-in real account!
  return {
    userId,
    isDemo: false,
    safetyChecksCount: 0,
    riskFlagsCount: 0,
    qrChecksCount: 0,
    messageChecksCount: 0,
    linkChecksCount: 0,
    reminders: [],
    transactions: [],
    disputes: [],
    savedDocuments: [],
    activity: [],
    conversations: [],
    notifications: [],
    privacy: {
      dpdpAnalyticsConsent: false,
      voiceProcessingConsent: false,
      fraudAlertNotifications: false,
      marketingOffersConsent: false,
      updatedAt: ts,
    },
    consentLedger: [
      { id: `csl-${crypto.randomUUID().slice(0, 8)}`, key: 'account_created', label: 'Account Consent Recorded', granted: true, updatedAt: ts },
    ],
    learning: {
      completedQuizIds: [],
      bestScorePercent: 0,
      totalAttempts: 0,
      lastCompletedAt: null,
    },
    achievements: [],
  };
}

export function getWorkspace(userId?: string | null): UserWorkspace {
  const key = userId && userId.trim() ? userId.trim() : DEMO_USER_ID;
  const isDemo = key === DEMO_USER_ID;
  if (!workspaces.has(key)) {
    workspaces.set(key, createFreshWorkspace(key, isDemo));
  }
  return workspaces.get(key)!;
}

export function resetUserWorkspace(userId: string): UserWorkspace {
  const isDemo = userId === DEMO_USER_ID;
  const fresh = createFreshWorkspace(userId, isDemo);
  workspaces.set(userId, fresh);
  return fresh;
}

export function logUserActivity(
  userId: string | null | undefined,
  entry: Omit<ActivityEntry, 'id' | 'userId' | 'timestamp'>
): ActivityEntry {
  const ws = getWorkspace(userId);
  const full: ActivityEntry = {
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    userId: ws.userId,
    timestamp: nowIso(),
    ...entry,
  };
  ws.activity.unshift(full);
  if (ws.activity.length > 200) ws.activity.length = 200;

  if (entry.category === 'qr_check') {
    ws.qrChecksCount += 1;
    ws.safetyChecksCount += 1;
  } else if (entry.category === 'message_check') {
    ws.messageChecksCount += 1;
    ws.safetyChecksCount += 1;
  } else if (entry.category === 'link_check') {
    ws.linkChecksCount += 1;
    ws.safetyChecksCount += 1;
  } else if (entry.category === 'payment_review' || entry.category === 'document_scan') {
    ws.safetyChecksCount += 1;
  }

  if (entry.status === 'high_risk' || entry.status === 'warning') {
    ws.riskFlagsCount += 1;
  }

  // Real achievement unlocking strictly from actual actions
  if (ws.safetyChecksCount >= 1 && !ws.achievements.some((a) => a.id === 'ach-first-check')) {
    ws.achievements.push({ id: 'ach-first-check', title: 'First Safety Check', unlockedAt: nowIso() });
  }
  if (ws.qrChecksCount >= 3 && !ws.achievements.some((a) => a.id === 'ach-qr-guardian')) {
    ws.achievements.push({ id: 'ach-qr-guardian', title: 'QR Guardian', unlockedAt: nowIso() });
  }
  if (ws.messageChecksCount >= 3 && !ws.achievements.some((a) => a.id === 'ach-scam-spotter')) {
    ws.achievements.push({ id: 'ach-scam-spotter', title: 'Scam Spotter', unlockedAt: nowIso() });
  }

  return full;
}

export function buildUserOverview(userId?: string | null) {
  const ws = getWorkspace(userId);

  // Build real 7-day trend from actual activity timestamps
  const today = new Date();
  const dailyTrend: Array<{ label: string; checks: number; flags: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayEvents = ws.activity.filter((a) => a.timestamp.slice(0, 10) === key);
    dailyTrend.push({
      label,
      checks: dayEvents.filter((a) =>
        ['qr_check', 'message_check', 'link_check', 'payment_review', 'document_scan'].includes(a.category)
      ).length,
      flags: dayEvents.filter((a) => a.status === 'high_risk' || a.status === 'warning').length,
    });
  }

  // Category distribution from actual records
  const categoryBreakdown = [
    { name: 'QR Checks', count: ws.qrChecksCount },
    { name: 'Messages', count: ws.messageChecksCount },
    { name: 'Links', count: ws.linkChecksCount },
    { name: 'Docs', count: ws.savedDocuments.length },
    { name: 'Reminders', count: ws.reminders.length },
  ];

  // Risk severity breakdown
  const safeCount = ws.activity.filter((a) => a.status === 'safe').length;
  const warningCount = ws.activity.filter((a) => a.status === 'warning').length;
  const highRiskCount = ws.activity.filter((a) => a.status === 'high_risk').length;

  const isFresh =
    ws.safetyChecksCount === 0 &&
    ws.reminders.length === 0 &&
    ws.savedDocuments.length === 0 &&
    ws.learning.totalAttempts === 0 &&
    ws.activity.length === 0;

  return {
    isDemo: ws.isDemo,
    isFresh,
    metrics: {
      safetyChecksCompleted: ws.safetyChecksCount,
      riskFlagsDetected: ws.riskFlagsCount,
      qrChecksCompleted: ws.qrChecksCount,
      scamMessagesAnalysed: ws.messageChecksCount,
      suspiciousLinksChecked: ws.linkChecksCount,
      savedDocumentsCount: ws.savedDocuments.length,
      activeRemindersCount: ws.reminders.length,
      learningStatus:
        ws.learning.totalAttempts === 0
          ? 'Not Started'
          : `${ws.learning.bestScorePercent}% Best`,
      learningScorePercent: ws.learning.bestScorePercent,
      achievementsCount: ws.achievements.length,
      practiceTransactionsCount: ws.transactions.length,
    },
    riskBreakdown: [
      { name: 'Low Risk', value: safeCount, color: '#10B981' },
      { name: 'Caution', value: warningCount, color: '#F59E0B' },
      { name: 'High Risk', value: highRiskCount, color: '#EF4444' },
    ],
    dailyTrend,
    categoryBreakdown,
    achievements: ws.achievements,
    recentActivity: ws.activity.slice(0, 6),
  };
}
