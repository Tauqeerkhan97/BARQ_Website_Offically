import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import type { AreaRecord } from './data/areasData';
import { BASE_AREAS, mergeAreasWithOverrides } from './data/areasData';
import type { DriverProfile, Language, PageId } from './types';
import {
  auth,
  formatReadableError,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  checkIsAdminEmail,
  ensureUserProfile,
  fetchAreaOverrides,
  fetchMyAreaNotifications,
  fetchMyDriverData,
  submitAreaNotification,
  updateUserProfileFields,
} from './lib/dbService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { AreasPage } from './pages/AreasPage';
import { RequestRidePage } from './pages/RequestRidePage';
import { SharedRidesPage } from './pages/SharedRidesPage';
import { OfferSeatsPage } from './pages/OfferSeatsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { DriveWithUsPage } from './pages/DriveWithUsPage';
import { AboutPage, ContactPage, SafetyPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

interface ToastItem {
  id: number;
  message: string;
  tone: 'ok' | 'err';
}

export default function App() {
  const [page, setPage] = useState<PageId>('home');
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('barq_lang');
    return saved === 'ur' ? 'ur' : 'en';
  });
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);

  const [areas, setAreas] = useState<AreaRecord[]>(BASE_AREAS);
  const [areasLoading, setAreasLoading] = useState(false);
  const [notifiedAreaIds, setNotifiedAreaIds] = useState<Set<string>>(new Set());
  const [prefill, setPrefill] = useState<{ pickup?: string; dropoff?: string } | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'err' = 'ok') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  // Sync HTML lang & dir for RTL Urdu support
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('barq_lang', lang);
  }, [lang]);

  // Test Firestore connection once on mount
  useEffect(() => {
    testConnection();
  }, []);

  const refreshAreas = useCallback(async () => {
    setAreasLoading(true);
    try {
      const overrides = await fetchAreaOverrides();
      setAreas(mergeAreasWithOverrides(BASE_AREAS, overrides));
    } finally {
      setAreasLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAreas();
  }, [refreshAreas]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.email) {
        try {
          const [roleInfo] = await Promise.all([
            checkIsAdminEmail(currentUser.email),
            ensureUserProfile({
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'BARQ User',
              email: currentUser.email,
              language: lang,
            }),
          ]);
          setIsAdmin(roleInfo.isAdmin);
          setIsSuperAdmin(roleInfo.isSuperAdmin);

          const [notifIds, driverData] = await Promise.all([
            fetchMyAreaNotifications(currentUser.uid).catch(() => [] as string[]),
            fetchMyDriverData(currentUser.uid).catch(() => null),
          ]);
          setNotifiedAreaIds(new Set(notifIds));
          setDriverProfile(driverData?.profile || null);
        } catch {
          setIsAdmin(false);
          setIsSuperAdmin(false);
        }
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setDriverProfile(null);
        setNotifiedAreaIds(new Set());
      }
      setAuthReady(true);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleLang = async () => {
    const next: Language = lang === 'en' ? 'ur' : 'en';
    setLang(next);
    if (user) {
      updateUserProfileFields(user.uid, { language: next }).catch(() => {});
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast(lang === 'ur' ? 'کامیابی سے لاگ اِن ہو گیا۔' : 'Signed in with Google.');
    } catch (err) {
      showToast(formatReadableError(err), 'err');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      if (page === 'admin') setPage('home');
      showToast(lang === 'ur' ? 'لاگ آؤٹ ہو گیا۔' : 'Signed out.');
    } catch (err) {
      showToast(formatReadableError(err), 'err');
    }
  };

  const handleNavigate = (
    target: PageId,
    nextPrefill?: { pickup?: string; dropoff?: string }
  ) => {
    if (nextPrefill) setPrefill(nextPrefill);
    setPage(target);
  };

  const handleNotifyMe = async (area: AreaRecord) => {
    if (!user) {
      sessionStorage.setItem(
        'barq_pending_notify',
        JSON.stringify({ id: area.id, name: area.name, tehsil: area.tehsil })
      );
      showToast(
        lang === 'ur'
          ? 'اطلاع محفوظ کرنے کے لیے گوگل سے لاگ اِن کریں۔'
          : 'Sign in with Google to save your Notify me request.'
      );
      await handleSignIn();
      return;
    }
    if (notifiedAreaIds.has(area.id)) {
      showToast(
        lang === 'ur'
          ? `${area.name} کے لیے آپ پہلے ہی شامل ہیں۔`
          : `You are already subscribed for ${area.name}.`
      );
      return;
    }
    try {
      await submitAreaNotification({
        uid: user.uid,
        areaId: area.id,
        areaName: area.name,
        tehsil: area.tehsil,
        email: user.email || '',
        mobile: '',
      });
      setNotifiedAreaIds((prev) => {
        const next = new Set(prev);
        next.add(area.id);
        return next;
      });
      showToast(
        lang === 'ur'
          ? `${area.name} کے لیے اطلاع محفوظ کر لی گئی۔`
          : `Saved Notify me request for ${area.name}.`
      );
    } catch (err) {
      showToast(formatReadableError(err), 'err');
    }
  };

  useEffect(() => {
    if (!user) return;
    const raw = sessionStorage.getItem('barq_pending_notify');
    if (!raw) return;
    sessionStorage.removeItem('barq_pending_notify');
    try {
      const pending = JSON.parse(raw) as { id: string; name: string; tehsil: string };
      if (!pending.id || !pending.name || notifiedAreaIds.has(pending.id)) return;
      submitAreaNotification({
        uid: user.uid,
        areaId: pending.id,
        areaName: pending.name,
        tehsil: pending.tehsil || 'Mansehra',
        email: user.email || '',
        mobile: '',
      })
        .then(() => {
          setNotifiedAreaIds((prev) => {
            const next = new Set(prev);
            next.add(pending.id);
            return next;
          });
          showToast(
            lang === 'ur'
              ? `${pending.name} کے لیے اطلاع محفوظ کر لی گئی۔`
              : `Saved Notify me request for ${pending.name}.`
          );
        })
        .catch(() => {});
    } catch {
      // ignore malformed storage
    }
  }, [user, lang, showToast]);

  return (
    <ErrorBoundary>
      <AppShell
        page={page}
        onNavigate={(p) => handleNavigate(p)}
        lang={lang}
        onToggleLang={handleToggleLang}
        user={user}
        authBusy={authBusy || !authReady}
        isAdmin={isAdmin}
        isSuperAdmin={isSuperAdmin}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      >
        {page === 'home' && (
          <HomePage lang={lang} areas={areas} onNavigate={handleNavigate} />
        )}
        {page === 'request-ride' && (
          <RequestRidePage
            lang={lang}
            user={user}
            areas={areas}
            notifiedAreaIds={notifiedAreaIds}
            prefill={prefill}
            onNotifyMe={handleNotifyMe}
            onSignIn={handleSignIn}
            onNavigate={(p) => handleNavigate(p)}
            onToast={showToast}
          />
        )}
        {page === 'shared-rides' && (
          <SharedRidesPage
            lang={lang}
            user={user}
            areas={areas}
            onSignIn={handleSignIn}
            onNavigate={(p) => handleNavigate(p)}
            onToast={showToast}
          />
        )}
        {page === 'offer-seats' && (
          <OfferSeatsPage
            lang={lang}
            user={user}
            driverProfile={driverProfile}
            areas={areas}
            notifiedAreaIds={notifiedAreaIds}
            onNotifyMe={handleNotifyMe}
            onSignIn={handleSignIn}
            onNavigate={(p) => handleNavigate(p)}
            onToast={showToast}
          />
        )}
        {page === 'my-bookings' && (
          <MyBookingsPage
            lang={lang}
            user={user}
            driverProfile={driverProfile}
            onSignIn={handleSignIn}
            onNavigate={(p) => handleNavigate(p)}
            onToast={showToast}
          />
        )}
        {page === 'drive-with-us' && (
          <DriveWithUsPage
            lang={lang}
            user={user}
            onSignIn={handleSignIn}
            onDriverProfileUpdated={setDriverProfile}
            onToast={showToast}
          />
        )}
        {page === 'safety' && <SafetyPage lang={lang} />}
        {page === 'areas' && (
          <AreasPage
            lang={lang}
            areas={areas}
            loading={areasLoading}
            notifiedAreaIds={notifiedAreaIds}
            onNotifyMe={handleNotifyMe}
            onRequestFromArea={(areaName) =>
              handleNavigate('request-ride', { pickup: areaName })
            }
          />
        )}
        {page === 'about' && <AboutPage lang={lang} />}
        {page === 'contact' && (
          <ContactPage
            lang={lang}
            user={user}
            onSignIn={handleSignIn}
            onToast={showToast}
          />
        )}
        {page === 'admin' && (
          <AdminPage
            lang={lang}
            user={user}
            isAdmin={isAdmin}
            isSuperAdmin={isSuperAdmin}
            areas={areas}
            onRefreshAreas={refreshAreas}
            onSignIn={handleSignIn}
            onToast={showToast}
          />
        )}
      </AppShell>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] px-4 py-3 rounded-xl shadow-xl flex items-center justify-between gap-3 text-sm font-medium ${
            toast.tone === 'err' ? 'bg-[#991B1B] text-white' : 'bg-[#0B0B0C] text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'err' ? (
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#FF7A00]" aria-hidden="true" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            className="p-1 text-white/75 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </ErrorBoundary>
  );
}
