/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { TrustedSummaryModal } from './components/TrustedSummaryModal';
import { ProfileDrawer } from './components/ProfileDrawer';
import { GuidedTourOverlay } from './components/GuidedTourOverlay';
import { ReferAndEarnModal } from './components/ReferAndEarnModal';
import { HelpFaqModal } from './components/HelpFaqModal';
import type { CalculatorKind } from './components/InteractiveCalculatorModal';
import { RakshakIntro } from './components/digital-city/RakshakIntro';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { ScanPage } from './pages/ScanPage';
import { SecurePinPage } from './pages/SecurePinPage';
import { AskRakshakPage } from './pages/AskRakshakPage';
import { SafetyToolsPage } from './pages/SafetyToolsPage';
import { OverviewPage } from './pages/OverviewPage';
import { ActivityPage } from './pages/ActivityPage';
import { TravelPage } from './pages/TravelPage';
import { BusinessPage } from './pages/BusinessPage';
import { BusinessAnalystPage } from './pages/BusinessAnalystPage';
import { DisputesPage } from './pages/DisputesPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { PassbookPage } from './pages/PassbookPage';
import { PitchPage } from './pages/PitchPage';
import {
  auth,
  loadTransactionsFromFirestore,
  saveTransactionToFirestore,
  signOutFirebase,
  subscribeFirebaseAuth,
  testFirestoreConnection,
} from './firebase';
import { apiGetTransactions, apiLogout, getAuthToken, setAuthToken } from './utils/api';
import { stopAllActiveMediaStreams } from './utils/mediaRegistry';
import type { AppRoute, AuthUser, PendingPayment, TransactionRecord } from './types';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/intro',
  '/auth',
  '/scan',
  '/secure-pin',
  '/ask',
  '/safety',
  '/overview',
  '/activity',
  '/travel',
  '/business',
  '/business/analyst',
  '/disputes',
  '/privacy',
  '/passbook',
  '/pitch',
];

function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return VALID_ROUTES.includes(clean as AppRoute) ? (clean as AppRoute) : '/';
}

function shouldShowSplash(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('autostart') === '1') return false;
  const r = resolveRoute(window.location.pathname);
  if (r !== '/') return false;
  try {
    if (sessionStorage.getItem('paytm_sahayak_splash_seen') === '1') return false;
    sessionStorage.setItem('paytm_sahayak_splash_seen', '1');
  } catch {
    // ignore storage errors
  }
  return true;
}

function shouldStartWithIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('autostart') === '1') return false;
  const r = resolveRoute(window.location.pathname);
  if (r !== '/') return false;
  try {
    if (sessionStorage.getItem('paytm_sahayak_intro_seen') === '1') return false;
    sessionStorage.setItem('paytm_sahayak_intro_seen', '1');
  } catch {
    // ignore storage errors
  }
  return true;
}

export default function App() {
  const [introAutoAuth, setIntroAutoAuth] = useState<boolean>(() => shouldStartWithIntro());
  const [showSplash, setShowSplash] = useState<boolean>(() => (introAutoAuth ? false : shouldShowSplash()));
  const [guestAllowed, setGuestAllowed] = useState<boolean>(false);
  const [route, setRoute] = useState<AppRoute>(() => {
    if (introAutoAuth) return '/intro';
    if (typeof window === 'undefined') return '/auth';
    const initial = resolveRoute(window.location.pathname);
    // Strict entry rule: opening "/" without signing in always goes to /auth (never direct dashboard)
    return initial === '/' ? '/auth' : initial;
  });
  const [user, setUser] = useState<AuthUser | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [summaryPayment, setSummaryPayment] = useState<PendingPayment | null>(null);
  const [pinPayment, setPinPayment] = useState<PendingPayment | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [referOpen, setReferOpen] = useState(false);
  const [faqsOpen, setFaqsOpen] = useState(false);
  const [externalCalcKind, setExternalCalcKind] = useState<CalculatorKind | null>(null);

  const maybeStartFirstTimeTour = useCallback(() => {
    try {
      if (sessionStorage.getItem('paytm_sahayak_tour_seen') === '1') return;
      sessionStorage.setItem('paytm_sahayak_tour_seen', '1');
    } catch {
      // ignore storage errors
    }
    setShowTour(true);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    // Strictly sever camera, mic, and TTS whenever entering /secure-pin or leaving /scan
    if (next === '/secure-pin' || next !== '/scan') {
      stopAllActiveMediaStreams();
    }
    setRoute(next);
    if (typeof window !== 'undefined' && window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Keep URL bar aligned when strict entry rule routes "/" -> "/intro" or "/auth"
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname !== route) {
      window.history.replaceState({}, '', route);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Validate Firestore connectivity & sync Firebase Auth state on boot
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeFirebaseAuth((fbUser) => {
      if (fbUser) {
        const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Paytm User';
        const base = displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'user';
        setUser({
          id: fbUser.uid,
          name: displayName,
          maskedPhone: fbUser.email || 'Firebase Verified',
          upiHandle: `${base}@ptsbi`,
          role: 'customer',
          createdAt: new Date().toISOString(),
          authProvider: 'firebase-google',
        });
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = resolveRoute(window.location.pathname);
      if (next === '/secure-pin') {
        stopAllActiveMediaStreams();
      }
      setRoute(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshTransactions = useCallback(async () => {
    try {
      const localList = await apiGetTransactions();
      if (auth.currentUser) {
        const cloudList = await loadTransactionsFromFirestore().catch(() => []);
        const mergedMap = new Map<string, TransactionRecord>();
        for (const tx of [...cloudList, ...localList]) {
          mergedMap.set(tx.id, tx);
        }
        setTransactions(Array.from(mergedMap.values()));
      } else {
        setTransactions(localList);
      }
    } catch {
      // ignore initial offline load
    }
  }, []);

  useEffect(() => {
    void refreshTransactions();
  }, [user, refreshTransactions]);

  const handleLogout = async () => {
    await signOutFirebase();
    await apiLogout();
    setAuthToken(null);
    setUser(null);
    setGuestAllowed(false);
    navigate('/auth');
  };

  const handleConfirmProceedToPin = (payment: PendingPayment) => {
    stopAllActiveMediaStreams();
    setSummaryPayment(null);
    setPinPayment(payment);
    navigate('/secure-pin');
  };

  // Records verified sandbox transaction metadata strictly WITHOUT accepting or touching any PIN
  const handleAuthorizeWithoutPinExposure = async (payment: PendingPayment): Promise<TransactionRecord> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/transactions/record', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        payeeName: payment.payeeName,
        bankVerifiedName: payment.bankVerifiedName,
        upiId: payment.upiId,
        amount: payment.amount,
        channel: payment.channel,
        category: payment.category,
        note: payment.note,
        riskScore: payment.risk.score,
        riskLevel: payment.risk.level,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Transaction failed');
    const created = data.transaction as TransactionRecord;

    // Persist to owner-isolated Enterprise Firestore when signed in with Firebase
    if (auth.currentUser) {
      await saveTransactionToFirestore(created).catch(() => {});
    }

    setTransactions((prev) => [created, ...prev]);
    return created;
  };

  return (
    <ErrorBoundary>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {route === '/intro' ? (
        <RakshakIntro
          autoFinishToAuth={introAutoAuth}
          onNavigate={(next) => {
            setIntroAutoAuth(false);
            navigate(next);
          }}
          onExploreDemo={() => {
            // Strict rule: skipping/closing intro routes to Login/Register (/auth), never direct dashboard
            setIntroAutoAuth(false);
            navigate('/auth');
          }}
          onStartDashboardTour={() => {
            setIntroAutoAuth(false);
            setGuestAllowed(true);
            setShowTour(true);
            navigate('/');
          }}
        />
      ) : route === '/auth' ? (
        <AuthPage
          onAuthenticated={(authedUser, token) => {
            if (token) setAuthToken(token);
            setUser(authedUser);
            setGuestAllowed(false);
            setIntroAutoAuth(false);
            navigate('/');
            maybeStartFirstTimeTour();
          }}
          onExploreDemo={() => {
            setIntroAutoAuth(false);
            setUser(null);
            setAuthToken(null);
            setGuestAllowed(true);
            navigate('/');
          }}
          onNavigate={(next) => {
            setIntroAutoAuth(false);
            navigate(next);
          }}
        />
      ) : (
        <div className="min-h-screen flex flex-col bg-[#F4F6F8] dark:bg-[#070A12] text-[#0F172A] dark:text-[#F1F5F9] overflow-x-hidden transition-colors duration-200">
          {route !== '/secure-pin' && route !== '/scan' && (
            <Navbar
              currentRoute={route}
              user={user}
              onNavigate={navigate}
              onLogout={handleLogout}
              onOpenDrawer={() => setDrawerOpen(true)}
            />
          )}

          <main className={`flex-1 w-full overflow-x-hidden ${route !== '/secure-pin' && route !== '/scan' ? 'pb-4' : ''}`}>
            {route === '/' && !user && !guestAllowed ? (
              <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Please register or sign in first to open your dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/auth')}
                  className="px-5 py-2.5 rounded-xl bg-[#002E6E] text-white text-sm font-bold cursor-pointer"
                >
                  Go to Register / Sign In →
                </button>
              </div>
            ) : (
              route === '/' && (
                <HomePage
                  user={user}
                  transactions={transactions}
                  onNavigate={navigate}
                  onStartConfirmation={(payment) => setSummaryPayment(payment)}
                  externalCalcKind={externalCalcKind}
                  onClearExternalCalc={() => setExternalCalcKind(null)}
                  onOpenFaqs={() => setFaqsOpen(true)}
                />
              )
            )}

            {route === '/pitch' && <PitchPage onNavigate={navigate} />}

            {route === '/safety' && <SafetyToolsPage />}

            {route === '/travel' && (
              <TravelPage
                onNavigate={navigate}
                onStartPracticePayment={(payment) => setSummaryPayment(payment)}
              />
            )}

            {route === '/ask' && <AskRakshakPage />}

            {route === '/overview' && <OverviewPage onNavigate={navigate} />}

            {route === '/activity' && <ActivityPage />}

            {route === '/scan' && (
              <ScanPage
                navigate={navigate}
                onStartConfirmation={(payment) => setSummaryPayment(payment)}
              />
            )}

            {route === '/secure-pin' && (
              <SecurePinPage
                payment={pinPayment}
                onAuthorizeWithoutPinExposure={handleAuthorizeWithoutPinExposure}
                onDone={() => {
                  setPinPayment(null);
                  navigate('/');
                }}
                onCancel={() => {
                  setPinPayment(null);
                  navigate('/');
                }}
              />
            )}

            {route === '/business' && <BusinessPage navigate={navigate} />}

            {route === '/business/analyst' && <BusinessAnalystPage navigate={navigate} />}

            {route === '/disputes' && <DisputesPage />}

            {route === '/privacy' && <PrivacyPage />}

            {route === '/passbook' && <PassbookPage transactions={transactions} />}
          </main>

          {route !== '/secure-pin' && route !== '/scan' && (
            <>
              <footer className="hidden lg:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101d]">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Paytm Sahayak AI — Think Before You Pay · Practice payment review environment</span>
                  <span>Partner UPI handles: @ptsbi · @pthdfc · @ptyes · @ptaxis</span>
                </div>
              </footer>
              <BottomNav currentRoute={route} onNavigate={navigate} />
            </>
          )}

          <ProfileDrawer
            open={drawerOpen}
            user={user}
            onClose={() => setDrawerOpen(false)}
            onNavigate={(next) => {
              if (next === '/intro') setIntroAutoAuth(false);
              navigate(next);
            }}
            onLogout={handleLogout}
            onReplayShortTour={() => setShowTour(true)}
            onOpenPocketMoney={() => {
              setExternalCalcKind('pocket-money');
              navigate('/');
            }}
            onOpenRefer={() => setReferOpen(true)}
            onOpenFaqs={() => setFaqsOpen(true)}
          />

          {showTour && (
            <GuidedTourOverlay
              onClose={() => setShowTour(false)}
              onNavigate={navigate}
            />
          )}

          {referOpen && (
            <ReferAndEarnModal
              user={user}
              onClose={() => setReferOpen(false)}
            />
          )}

          {faqsOpen && (
            <HelpFaqModal
              onClose={() => setFaqsOpen(false)}
              onOpenAskAi={() => navigate('/ask')}
            />
          )}

          {summaryPayment && (
            <TrustedSummaryModal
              payment={summaryPayment}
              onConfirmProceedToPin={handleConfirmProceedToPin}
              onCancel={() => setSummaryPayment(null)}
            />
          )}
        </div>
      )}
    </ErrorBoundary>
  );
}
