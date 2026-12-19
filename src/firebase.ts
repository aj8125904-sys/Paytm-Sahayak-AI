// Client-side Firebase initialization for Paytm Sahayak AI.
// NOTE: SecurePinPage.tsx MUST NEVER import this file (strict air-gap isolation).

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  getDocs,
  setDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { TransactionRecord } from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Explicit database ID is critical for Enterprise Firestore provisioning
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on non-existent test doc is expected when rules deny public reads
    return true;
  }
}

export async function signInWithFirebaseGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await ensureUserProfile(user);
  return user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth).catch(() => {});
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return clean || `${fallbackPrefix}-${Date.now()}`;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const safeName = (user.displayName || user.email?.split('@')[0] || 'Paytm User').slice(0, 80);
    const safeHandle = `${safeName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'user'}@ptsbi`;
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: safeName,
        upiHandle: safeHandle,
        role: 'customer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTransactionToFirestore(tx: TransactionRecord): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const uid = sanitizeId(user.uid, 'usr');
  const txId = sanitizeId(tx.id, 'tx');
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', txId), {
      id: txId,
      ownerId: uid,
      utr: String(tx.utr || `UTR${Date.now()}`).slice(0, 40),
      payeeName: String(tx.payeeName || 'Recipient').slice(0, 100),
      upiId: String(tx.upiId || 'merchant@ptsbi').slice(0, 80),
      amount: Math.max(0, Math.min(500000, Number(tx.amount) || 0)),
      fee: Math.max(0, Math.min(5000, Number(tx.fee) || 0)),
      channel: tx.channel === 'P2M' ? 'P2M' : 'P2P',
      riskLevel: ['LOW', 'MEDIUM', 'HIGH'].includes(tx.riskLevel) ? tx.riskLevel : 'LOW',
      riskScore: Math.max(0, Math.min(100, Number(tx.riskScore) || 0)),
      category: String(tx.category || 'Transfer').slice(0, 50),
      note: String(tx.note || '').slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadTransactionsFromFirestore(): Promise<TransactionRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}/transactions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'transactions'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        utr: String(data.utr || 'UTR000000'),
        payeeName: String(data.payeeName || 'Recipient'),
        bankVerifiedName: String(data.payeeName || 'VERIFIED RECIPIENT').toUpperCase(),
        upiId: String(data.upiId || 'merchant@ptsbi'),
        amount: Number(data.amount || 0),
        fee: Number(data.fee || 0),
        totalDebited: Number(data.amount || 0) + Number(data.fee || 0),
        channel: data.channel === 'P2M' ? 'P2M' : 'P2P',
        status: 'SUCCESS',
        riskLevel: (data.riskLevel || 'LOW') as 'LOW' | 'MEDIUM' | 'HIGH',
        riskScore: Number(data.riskScore || 0),
        category: String(data.category || 'Transfer'),
        note: String(data.note || ''),
        timestamp: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        direction: 'DEBIT',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logActivityToFirestore(entry: {
  id: string;
  category: string;
  title: string;
  summary?: string;
  status: 'safe' | 'warning' | 'high_risk' | 'info' | 'completed';
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const uid = sanitizeId(user.uid, 'usr');
  const actId = sanitizeId(entry.id, 'act');
  const path = `users/${uid}/activity/${actId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activity', actId), {
      id: actId,
      ownerId: uid,
      category: entry.category.slice(0, 48),
      title: entry.title.slice(0, 140),
      summary: (entry.summary || '').slice(0, 400),
      status: entry.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
