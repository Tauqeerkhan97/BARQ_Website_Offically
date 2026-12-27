import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  LogIn,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import type { Language, PageId } from '../types';
import { getTranslations } from '../lib/i18n';

interface AppShellProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  lang: Language;
  onToggleLang: () => void;
  user: User | null;
  authBusy: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell({
  page,
  onNavigate,
  lang,
  onToggleLang,
  user,
  authBusy,
  isAdmin,
  isSuperAdmin,
  onSignIn,
  onSignOut,
  children,
}: AppShellProps) {
  const t = getTranslations(lang);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isHome = page === 'home';

  const go = (target: PageId) => {
    setDrawerOpen(false);
    onNavigate(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const menuLinks: { id: PageId; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'request-ride', label: t.nav.requestRide },
    { id: 'shared-rides', label: t.nav.sharedRides },
    { id: 'offer-seats', label: t.nav.offerSeats },
    { id: 'my-bookings', label: t.nav.myBookings },
    { id: 'drive-with-us', label: t.nav.driveWithUs },
    { id: 'areas', label: t.nav.areas },
    { id: 'safety', label: t.nav.safety },
    { id: 'about', label: t.nav.about },
    { id: 'contact', label: t.nav.contact },
  ];

  return (
    <div
      className="min-h-screen flex flex-col bg-white text-[#141518]"
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
    >
      {/* Top Bar: BARQ logo on left, ONLY two white rounded buttons ("EN / اردو" and "Menu") on right */}
      <header
        className={
          isHome
            ? 'absolute top-0 left-0 right-0 z-40 h-20 sm:h-24'
            : 'sticky top-0 z-40 h-20 bg-[#0B0B0C]'
        }
      >
        <div
          dir="ltr"
          className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3 sm:gap-4"
        >
          <button
            type="button"
            onClick={() => go('home')}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 shadow-sm shrink-0 whitespace-nowrap barq-ring-focus hover:opacity-95 transition-opacity"
            aria-label="BARQ Home"
          >
            <img
              src="/assets/aistudio/logo_67c83454.jfif"
              alt="BARQ logo"
              referrerPolicy="no-referrer"
              className="h-7 w-7 sm:h-8 sm:w-8 object-contain"
            />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B0B0C]">
              BARQ
            </span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-full bg-white text-[#0B0B0C] text-xs sm:text-sm font-semibold shadow-sm hover:bg-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 barq-ring-focus"
              aria-label="Toggle language between English and Urdu"
            >
              EN / اردو
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 sm:px-5 rounded-full bg-white text-[#0B0B0C] text-xs sm:text-sm font-semibold shadow-sm hover:bg-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 barq-ring-focus"
              aria-label={t.nav.menu}
            >
              <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.menu}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Navigation & Account Drawer (borderless, separated by space & soft surface fill) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="w-full max-w-sm bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 bg-[#0B0B0C] text-white">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-white p-1">
                  <img
                    src="/assets/aistudio/logo_67c83454.jfif"
                    alt="BARQ"
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 object-contain"
                  />
                </div>
                <span className="font-display font-bold text-lg tracking-tight">BARQ</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t.nav.close}
                className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Account Panel */}
              <div className="p-5 rounded-2xl bg-[#F4F5F7] space-y-3">
                {user ? (
                  <>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B0B0C] truncate">
                        {user.displayName || 'BARQ Account'}
                      </p>
                      <p className="text-xs text-[#5A5D66] truncate">{user.email}</p>
                      {isAdmin && (
                        <p className="text-xs font-semibold text-[#E81D00] mt-1">
                          {isSuperAdmin ? 'Superadmin' : 'Admin'}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onSignOut();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-sm font-semibold text-[#0B0B0C] hover:bg-[#EAECEF] transition-colors"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      {t.nav.signOut}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      setDrawerOpen(false);
                      onSignIn();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#0B0B0C] text-white text-sm font-semibold hover:bg-[#22242A] transition-colors disabled:opacity-60"
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    {t.nav.signIn}
                  </button>
                )}
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1">
                {menuLinks.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => go(link.id)}
                    className={`w-full text-start px-4 py-3 rounded-xl text-sm transition-colors ${
                      page === link.id
                        ? 'bg-[#FF6A00] text-[#0B0B0C] font-bold'
                        : 'text-[#141518] font-medium hover:bg-[#F4F5F7]'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className={`w-full text-start px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
                      page === 'admin'
                        ? 'bg-[#FF6A00] text-[#0B0B0C]'
                        : 'text-[#0B0B0C] hover:bg-[#F4F5F7]'
                    }`}
                  >
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {t.nav.admin}
                  </button>
                )}
              </nav>

              {/* Secondary Language Toggle inside Menu */}
              <button
                type="button"
                onClick={onToggleLang}
                className="w-full px-4 py-3 rounded-full bg-[#F4F5F7] text-sm font-semibold text-[#0B0B0C] hover:bg-[#EAECEF] transition-colors"
              >
                {lang === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer (pure black surface, zero divider lines) */}
      <footer className="bg-[#0B0B0C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2.5 rounded-xl bg-white px-3 py-1.5">
                <img
                  src="/assets/aistudio/logo_67c83454.jfif"
                  alt="BARQ logo"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 object-contain"
                />
                <span className="font-display text-xl font-bold tracking-tight text-[#0B0B0C]">
                  BARQ
                </span>
              </div>
              <p className="text-lg font-semibold text-white">{t.tagline}</p>
              <p className="text-sm text-white/70 max-w-sm leading-relaxed">{t.footer.desc}</p>
              <button
                type="button"
                onClick={onToggleLang}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white text-[#0B0B0C] text-xs font-semibold hover:bg-[#F4F5F7] transition-colors"
              >
                {lang === 'ur' ? 'English' : 'اردو'}
              </button>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-sm font-semibold text-white">{t.footer.product}</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li>
                  <button type="button" onClick={() => go('request-ride')} className="hover:text-white transition-colors">
                    {t.nav.requestRide}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('shared-rides')} className="hover:text-white transition-colors">
                    {t.nav.sharedRides}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('offer-seats')} className="hover:text-white transition-colors">
                    {t.nav.offerSeats}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('my-bookings')} className="hover:text-white transition-colors">
                    {t.nav.myBookings}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('areas')} className="hover:text-white transition-colors">
                    {t.nav.areas}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="text-sm font-semibold text-white">{t.footer.company}</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li>
                  <button type="button" onClick={() => go('drive-with-us')} className="hover:text-white transition-colors">
                    {t.nav.driveWithUs}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('safety')} className="hover:text-white transition-colors">
                    {t.nav.safety}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('about')} className="hover:text-white transition-colors">
                    {t.nav.about}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('contact')} className="hover:text-white transition-colors">
                    {t.nav.contact}
                  </button>
                </li>
                {isAdmin && (
                  <li>
                    <button type="button" onClick={() => go('admin')} className="hover:text-white text-[#FF6A00] transition-colors">
                      {t.nav.admin}
                    </button>
                  </li>
                )}
              </ul>
              <p className="pt-2 text-xs text-white/55 leading-relaxed">{t.footer.legalNote}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-white/55">
            <span>{t.footer.copyright}</span>
            <span>{t.launchLine}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
