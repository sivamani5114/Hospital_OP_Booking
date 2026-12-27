import React, { useState, useEffect, Suspense, lazy } from 'react';
import { DbProvider } from './context/DbContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Toast from './components/common/Toast';
import ErrorBoundary from './components/common/ErrorBoundary';
import BottomNav from './components/common/BottomNav';

// Code-split routes/portals for faster initial load
const PortalSelection = lazy(() => import('./components/auth/PortalSelection'));
const UserLogin = lazy(() => import('./components/auth/UserLogin'));
const HospitalLogin = lazy(() => import('./components/auth/HospitalLogin'));
const AdminLogin = lazy(() => import('./components/auth/AdminLogin'));
const PatientRegister = lazy(() => import('./components/auth/PatientRegister'));
const HospitalRegister = lazy(() => import('./components/auth/HospitalRegister'));
const UserPortal = lazy(() => import('./components/user/UserPortal'));
const HospitalPortal = lazy(() => import('./components/hospital/HospitalPortal'));
const AdminPortal = lazy(() => import('./components/admin/AdminPortal'));
const LegalPages = lazy(() => import('./components/common/LegalPages'));

const PATH_TO_VIEW = {
  '/': 'PORTAL_SELECT',
  '/login': 'USER_LOGIN',
  '/register': 'PATIENT_REGISTER',
  '/hospital/login': 'HOSPITAL_LOGIN',
  '/hospital/register': 'HOSPITAL_REGISTER',
  '/admin/login': 'ADMIN_LOGIN',
  '/portal': 'PORTAL_SELECT',
  '/privacy': 'LEGAL_privacy',
  '/terms': 'LEGAL_terms',
  '/refund': 'LEGAL_refund',
  '/contact': 'LEGAL_contact',
};

const VIEW_TO_PATH = {
  PORTAL_SELECT: '/',
  USER_LOGIN: '/login',
  PATIENT_REGISTER: '/register',
  HOSPITAL_LOGIN: '/hospital/login',
  HOSPITAL_REGISTER: '/hospital/register',
  ADMIN_LOGIN: '/admin/login',
};

function resolveInitialRoute() {
  if (typeof window === 'undefined') return { view: 'PORTAL_SELECT', legal: null, notFound: false };
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const mapped = PATH_TO_VIEW[path];
  if (!mapped) return { view: 'PORTAL_SELECT', legal: null, notFound: true };
  if (mapped.startsWith('LEGAL_')) {
    return { view: 'PORTAL_SELECT', legal: mapped.replace('LEGAL_', ''), notFound: false };
  }
  return { view: mapped, legal: null, notFound: false };
}

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center p-12 text-xs font-semibold text-slate-500">
      Loading CarePulse OP...
    </div>
  );
}

function NotFoundPage({ onHome }) {
  return (
    <main className="flex-1 flex items-center justify-center p-6 animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center max-w-md w-full shadow-sm space-y-4">
        <p className="text-5xl font-extrabold font-outfit text-slate-300">404</p>
        <h1 className="text-xl font-extrabold text-slate-900 font-outfit">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The page you opened does not exist or may have moved.
        </p>
        <button
          type="button"
          onClick={onHome}
          className="px-5 py-2.5 bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-200 rounded-xl text-sm font-bold cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </main>
  );
}

function MainApp() {
  const { currentUser, logout } = useAuth();
  const initial = resolveInitialRoute();
  const [authView, setAuthView] = useState(initial.view);
  const [legalPage, setLegalPage] = useState(initial.legal);
  const [notFound, setNotFound] = useState(initial.notFound);

  const navigate = (view) => {
    setLegalPage(null);
    setNotFound(false);
    setAuthView(view);
    const nextPath = VIEW_TO_PATH[view] || '/';
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLegal = (page) => {
    setNotFound(false);
    setLegalPage(page);
    const nextPath = `/${page}`;
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => {
      const r = resolveInitialRoute();
      setAuthView(r.view);
      setLegalPage(r.legal);
      setNotFound(r.notFound);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (currentUser && typeof window !== 'undefined' && !legalPage && !notFound) {
      if (window.location.pathname !== '/portal') {
        window.history.replaceState({}, '', '/portal');
      }
    }
  }, [currentUser, legalPage, notFound]);

  const handleBackToPortals = () => navigate('PORTAL_SELECT');

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-sky-200 selection:text-slate-900 bg-slate-50 text-slate-900">
      <div className="flex-1 flex flex-col w-full">
        <Navbar
          authView={authView}
          onNavigate={navigate}
          appPortalMode="ALL"
        />
        <Toast />

        <Suspense fallback={<PageLoader />}>
          {notFound ? (
            <NotFoundPage onHome={handleBackToPortals} />
          ) : legalPage ? (
            <LegalPages initialPage={legalPage} onBack={handleBackToPortals} />
          ) : !currentUser ? (
            <div className="flex-1 flex flex-col w-full pt-1">
              {authView === 'PORTAL_SELECT' && (
                <main className="w-full px-3 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 flex items-center justify-center">
                  <PortalSelection onSelectPortal={navigate} />
                </main>
              )}

              {authView === 'USER_LOGIN' && (
                <div className="flex-1 w-full flex">
                  <UserLogin
                    onGoBack={handleBackToPortals}
                    onBackToPortals={handleBackToPortals}
                    onGoToRegister={() => navigate('PATIENT_REGISTER')}
                    onGoToHospitalLogin={() => navigate('HOSPITAL_LOGIN')}
                    onGoToAdminLogin={() => navigate('ADMIN_LOGIN')}
                  />
                </div>
              )}

              {authView === 'HOSPITAL_LOGIN' && (
                <div className="flex-1 w-full flex">
                  <HospitalLogin
                    onGoBack={handleBackToPortals}
                    onBackToPortals={handleBackToPortals}
                    onGoToRegister={() => navigate('HOSPITAL_REGISTER')}
                  />
                </div>
              )}

              {authView === 'ADMIN_LOGIN' && (
                <div className="flex-1 w-full flex">
                  <AdminLogin
                    onGoBack={handleBackToPortals}
                    onBackToPortals={handleBackToPortals}
                  />
                </div>
              )}

              {authView === 'PATIENT_REGISTER' && (
                <div className="flex-1 w-full flex">
                  <PatientRegister
                    onGoToLogin={() => navigate('USER_LOGIN')}
                    onGoToHospitalRegister={() => navigate('HOSPITAL_REGISTER')}
                  />
                </div>
              )}

              {authView === 'HOSPITAL_REGISTER' && (
                <div className="flex-1 w-full flex">
                  <HospitalRegister
                    onGoToLogin={() => navigate('HOSPITAL_LOGIN')}
                    onGoToPatientRegister={() => navigate('PATIENT_REGISTER')}
                  />
                </div>
              )}
            </div>
          ) : (
            <main className="w-full px-3 sm:px-5 md:px-6 lg:px-8 py-5 sm:py-7 flex-1 animate-fadeIn">
              {currentUser.role === 'USER' && <UserPortal />}
              {currentUser.role === 'HOSPITAL' && <HospitalPortal />}
              {currentUser.role === 'ADMIN' && <AdminPortal />}
              {currentUser.role !== 'USER' && currentUser.role !== 'HOSPITAL' && currentUser.role !== 'ADMIN' && (
                <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-3">
                  <p className="font-bold text-slate-900">Account role not recognised.</p>
                  <p className="text-sm text-slate-600">Please logout and login again, or contact support.</p>
                  <button
                    type="button"
                    onClick={() => { logout(); navigate('PORTAL_SELECT'); }}
                    className="px-4 py-2 bg-sky-100 text-sky-900 border border-sky-200 rounded-xl text-sm font-bold cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              )}
            </main>
          )}
        </Suspense>
      </div>

      <footer className="border-t border-slate-200 bg-white/95 py-4 text-xs text-slate-500 w-full mt-4">
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-slate-700">© 2026 CarePulse OP</span>
            <span className="text-slate-300">•</span>
            <span>Hospital OP Booking Platform</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-600 font-medium">
            <button type="button" onClick={() => openLegal('privacy')} className="hover:text-slate-900 cursor-pointer font-semibold">Privacy</button>
            <button type="button" onClick={() => openLegal('terms')} className="hover:text-slate-900 cursor-pointer font-semibold">Terms</button>
            <button type="button" onClick={() => openLegal('refund')} className="hover:text-slate-900 cursor-pointer font-semibold">Refunds</button>
            <button type="button" onClick={() => openLegal('contact')} className="hover:text-slate-900 cursor-pointer font-semibold">Contact</button>
          </div>
        </div>
      </footer>

      <BottomNav
        currentUser={currentUser}
        authView={authView}
        onNavigate={navigate}
        onLegal={openLegal}
        onLogout={() => { logout(); navigate('PORTAL_SELECT'); }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DbProvider>
        <AuthProvider>
          <LanguageProvider>
            <MainApp />
          </LanguageProvider>
        </AuthProvider>
      </DbProvider>
    </ErrorBoundary>
  );
}
