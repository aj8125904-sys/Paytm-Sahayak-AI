// Client API module for Rakshak AI.
// NOTE: SecurePinPage.tsx MUST NEVER import this file (strict air-gap isolation).

import type {
  ActivityEntry,
  Contact,
  ConsentLedgerItem,
  ConversationThread,
  FeeBreakdown,
  LinkCheckResponse,
  NotificationItem,
  OverviewResponse,
  RiskAssessment,
  ScamAnalysisResponse,
  TransactionRecord,
  TravelSearchResponse,
} from '../types';

let authTokenMemory: string | null = null;

export function setAuthToken(token: string | null): void {
  authTokenMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenMemory;
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (authTokenMemory) {
    headers.Authorization = `Bearer ${authTokenMemory}`;
  }
  return headers;
}

export function createUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function apiGetAuthStatus() {
  const res = await fetch('/api/auth/status', { headers: buildHeaders() });
  if (!res.ok) throw new Error('Could not check authentication status.');
  return res.json() as Promise<{
    supabaseConfigured: boolean;
    smsProviderConfigured: boolean;
    mode: 'live' | 'local-demo-otp';
    notice: string;
  }>;
}

export async function apiSendOtp(payload: { phone: string; mode: 'register' | 'signin'; name?: string }) {
  const res = await fetch('/api/auth/send-otp', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not send SMS OTP.');
  return data as {
    ok: boolean;
    maskedPhone: string;
    expiresInSec: number;
    message?: string;
    deliveryToken?: string | null;
    deliveryUrls?: { whatsapp: string; sms: string } | null;
  };
}

export async function apiLaunchOtp(payload: { token: string; channel?: 'whatsapp' | 'sms' }) {
  const res = await fetch('/api/auth/otp-launch', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not prepare WhatsApp/SMS delivery.');
  return data as {
    ok: boolean;
    whatsappNativeUrl: string;
    whatsappWebUrl: string;
    smsUrl: string;
  };
}

export async function apiVerifyOtp(payload: { phone: string; otp: string; mode: 'register' | 'signin' }) {
  const res = await fetch('/api/auth/verify-otp', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'OTP verification failed.');
  return data as {
    ok: boolean;
    token: string;
    user: { id: string; name: string; maskedPhone: string; upiHandle: string; role: 'customer' | 'merchant'; createdAt: string };
  };
}

export async function apiLogout() {
  await fetch('/api/auth/logout', { method: 'POST', headers: buildHeaders() }).catch(() => {});
  authTokenMemory = null;
}

export async function apiGetContacts(q = ''): Promise<Contact[]> {
  const res = await fetch(`/api/contacts?q=${encodeURIComponent(q)}`, { headers: buildHeaders() });
  const data = await res.json();
  return data.contacts || [];
}

export async function apiGetOverview(): Promise<OverviewResponse> {
  const res = await fetch('/api/overview', { headers: buildHeaders() });
  if (!res.ok) throw new Error('Unable to load overview.');
  return res.json();
}

export async function apiSearchLiveTravel(payload: {
  mode: 'flight' | 'bus' | 'train' | 'hotel';
  from: string;
  to?: string;
  date?: string;
  passengers?: number;
}): Promise<TravelSearchResponse> {
  const res = await fetch('/api/travel/live-search', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Live travel search failed.');
  return data as TravelSearchResponse;
}

export interface LiveMetalRates {
  ok: boolean;
  isLive: boolean;
  gold24kPerGramInr: number;
  gold22kPerGramInr: number;
  gold24kWithGstPerGramInr: number;
  silver999PerGramInr: number;
  silver999WithGstPerGramInr: number;
  goldUsdPerOz: number;
  silverUsdPerOz: number;
  usdToInr: number;
  source: string;
  updatedAt: string;
  note: string;
}

export async function apiGetMetalRates(refresh = false): Promise<LiveMetalRates> {
  const res = await fetch(`/api/rates/metals${refresh ? '?refresh=1' : ''}`, { headers: buildHeaders() });
  if (!res.ok) throw new Error('Unable to sync live gold & silver rates.');
  return res.json() as Promise<LiveMetalRates>;
}

export async function apiAnalyseScamMessage(message: string): Promise<ScamAnalysisResponse> {
  const res = await fetch('/api/safety/analyse-message', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Message analysis failed.');
  return data as ScamAnalysisResponse;
}

export async function apiCheckLink(url: string): Promise<LinkCheckResponse> {
  const res = await fetch('/api/safety/check-link', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Link inspection failed.');
  return data as LinkCheckResponse;
}

export async function apiSplitBill(amount: string | number, people: number | string[]) {
  const res = await fetch('/api/tools/split-bill', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ amount, people }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not split bill.');
  return data as {
    ok: boolean;
    totalPaise: number;
    totalFormatted: string;
    remainderPaise: number;
    shares: Array<{ participant: number; label: string; paise: number; rupees: number; formatted: string }>;
  };
}

export async function apiGetConversations(): Promise<ConversationThread[]> {
  const res = await fetch('/api/ask-rakshak', { headers: buildHeaders() });
  const data = await res.json();
  return data.conversations || [];
}

export async function apiAskRakshak(message: string, conversationId?: string) {
  const res = await fetch('/api/ask-rakshak', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ message, conversationId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not get reply from Ask Rakshak.');
  return data as {
    conversation: ConversationThread;
    reply: { id: string; role: 'assistant'; text: string; timestamp: string; provider?: string; language?: string };
    blocked: boolean;
    provider: string;
  };
}

export async function apiDeleteChatMessage(conversationId: string, messageId: string) {
  const res = await fetch(
    `/api/ask-rakshak/messages/${encodeURIComponent(conversationId)}/${encodeURIComponent(messageId)}`,
    { method: 'DELETE', headers: buildHeaders() }
  );
  return res.json();
}

export async function apiClearConversations() {
  const res = await fetch('/api/ask-rakshak/clear', { method: 'DELETE', headers: buildHeaders() });
  return res.json();
}

export async function apiGetActivity(params?: { q?: string; category?: string; status?: string }) {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.category) sp.set('category', params.category);
  if (params?.status) sp.set('status', params.status);
  const res = await fetch(`/api/activity?${sp.toString()}`, { headers: buildHeaders() });
  const data = await res.json();
  return data as { activity: ActivityEntry[]; total: number; isDemo: boolean };
}

export async function apiDeleteActivity(id: string) {
  const res = await fetch(`/api/activity/${encodeURIComponent(id)}`, { method: 'DELETE', headers: buildHeaders() });
  return res.json();
}

export async function apiClearActivity() {
  const res = await fetch('/api/activity', { method: 'DELETE', headers: buildHeaders() });
  return res.json();
}

export async function apiGetNotifications(): Promise<NotificationItem[]> {
  const res = await fetch('/api/notifications', { headers: buildHeaders() });
  const data = await res.json();
  return data.notifications || [];
}

export async function apiMarkAllNotificationsRead() {
  const res = await fetch('/api/notifications/read-all', { method: 'POST', headers: buildHeaders() });
  const data = await res.json();
  return data.notifications || [];
}

export async function apiCompleteQuiz(scorePercent: number, completedIds: string[]) {
  const res = await fetch('/api/learning/complete', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ scorePercent, completedIds }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save quiz progress.');
  return data;
}

export interface VoiceIntentResponse {
  intentId: string;
  blocked: boolean;
  amount: number | null;
  recipientQuery?: string;
  needsDisambiguation?: boolean;
  matches: Contact[];
  selectedContact?: Contact | null;
  risk?: RiskAssessment;
  fee?: FeeBreakdown;
  language: string;
  locale: string;
  replyText: string;
  provider: string;
  idempotentReplay: boolean;
  idempotencyKey: string;
}

export async function apiParseVoiceIntent(utterance: string, idempotencyKey: string): Promise<VoiceIntentResponse> {
  const res = await fetch('/api/voice/parse-intent', {
    method: 'POST',
    headers: buildHeaders({ 'Idempotency-Key': idempotencyKey }),
    body: JSON.stringify({ utterance }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to parse voice command.');
  return data as VoiceIntentResponse;
}

export async function apiEvaluateRisk(payload: {
  amount: number;
  upiId: string;
  payeeName: string;
  channel: 'P2P' | 'P2M';
  isNewPayee: boolean;
  merchantMonthlyVolume?: number;
  note?: string;
  frameworkLiveOverride?: boolean;
}): Promise<{ risk: RiskAssessment; fee: FeeBreakdown }> {
  const res = await fetch('/api/payment/evaluate-risk', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Risk evaluation failed.');
  return data;
}

export interface DocVerifyResponse {
  upiId: string;
  payeeName?: string;
  note?: string;
  accountNumber: string;
  ifsc: string;
  amount: number | null;
  tamperWarning: string | null;
  injectionBlocked: boolean;
  language: string;
  locale: string;
  refusalMessage: string | null;
  provider: string;
}

export async function apiExtractAndVerifyDoc(payload: {
  ocrText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  fileName?: string;
}): Promise<DocVerifyResponse> {
  const res = await fetch('/api/document/extract-and-verify', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Document verification failed.');
  return data as DocVerifyResponse;
}

export async function apiGetBusinessSummary() {
  const res = await fetch('/api/merchant/business-summary', { headers: buildHeaders() });
  if (!res.ok) throw new Error('Unable to load business summary.');
  return res.json();
}

export async function apiGetAnalyticsDeep(days: number) {
  const res = await fetch(`/api/merchant/analytics-deep?days=${days}`, { headers: buildHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load analytics.');
  return data;
}

export async function apiAnalystChat(question: string, days = 30) {
  const res = await fetch('/api/merchant/analyst-chat', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ question, days }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Analyst reply failed.');
  return data as { reply: string; language: string; locale: string; blocked: boolean; provider: string };
}

export async function apiGetReminders() {
  const res = await fetch('/api/merchant/reminders', { headers: buildHeaders() });
  const data = await res.json();
  return data.reminders || [];
}

export async function apiAddReminder(payload: {
  title: string;
  dueDate: string;
  amount?: number;
  category: 'GST' | 'Supplier' | 'Rent' | 'Utility' | 'Collection' | 'Personal' | 'Subscription';
}) {
  const res = await fetch('/api/merchant/reminders', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save reminder.');
  return data;
}

export async function apiDeleteReminder(id: string) {
  const res = await fetch(`/api/merchant/reminders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  return res.json();
}

export async function apiGetDisputes() {
  const res = await fetch('/api/disputes', { headers: buildHeaders() });
  const data = await res.json();
  return data.disputes || [];
}

export async function apiCreateEvidencePack(payload: {
  utr: string;
  amount: number;
  payeeName: string;
  reason: string;
}) {
  const res = await fetch('/api/disputes/evidence-pack', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not generate evidence pack.');
  return data;
}

export async function apiGetPrivacyConsents() {
  const res = await fetch('/api/privacy/consents', { headers: buildHeaders() });
  const data = await res.json();
  return data as {
    consents: {
      dpdpAnalyticsConsent: boolean;
      voiceProcessingConsent: boolean;
      fraudAlertNotifications: boolean;
      marketingOffersConsent: boolean;
      updatedAt: string;
    };
    ledger: ConsentLedgerItem[];
  };
}

export async function apiSavePrivacyConsents(payload: {
  dpdpAnalyticsConsent: boolean;
  voiceProcessingConsent: boolean;
  fraudAlertNotifications: boolean;
  marketingOffersConsent: boolean;
}) {
  const res = await fetch('/api/privacy/consents', {
    method: 'PUT',
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save privacy settings.');
  return data as {
    consents: {
      dpdpAnalyticsConsent: boolean;
      voiceProcessingConsent: boolean;
      fraudAlertNotifications: boolean;
      marketingOffersConsent: boolean;
      updatedAt: string;
    };
    ledger: ConsentLedgerItem[];
  };
}

export async function apiResetUserData() {
  const res = await fetch('/api/privacy/reset-data', { method: 'POST', headers: buildHeaders() });
  return res.json();
}

export async function apiGetTransactions(): Promise<TransactionRecord[]> {
  const res = await fetch('/api/transactions', { headers: buildHeaders() });
  const data = await res.json();
  return data.transactions || [];
}
