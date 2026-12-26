import React, { useState } from 'react';
import { DbProvider } from './context/DbContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Toast from './components/common/Toast';
import PortalSelection from './components/auth/PortalSelection';
import UserLogin from './components/auth/UserLogin';
import HospitalLogin from './components/auth/HospitalLogin';
import AdminLogin from './components/auth/AdminLogin';
import PatientRegister from './components/auth/PatientRegister';
import HospitalRegister from './components/auth/HospitalRegister';
import UserPortal from './components/user/UserPortal';
import HospitalPortal from './components/hospital/HospitalPortal';
import AdminPortal from './components/admin/AdminPortal';

import ErrorBoundary from './components/common/ErrorBoundary';
import LegalPages from './components/common/LegalPages';
import BottomNav from './components/common/BottomNav';

function MainApp() {
  const { currentUser, logout } = useAuth();
  const [legalPage, setLegalPage] = useState(null);
  
  // Read Portal Type from Environment Variable or URL Query
  const getAppPortalMode = () => {
    // 1. Env variable (Vercel Project specific if set)
    const envPortal = import.meta.env.VITE_PORTAL_TYPE;
    if (envPortal && envPortal !== 'ALL') return envPortal.toUpperCase();

    // 2. URL Search Param ?portal=patient | ?portal=hospital | ?portal=admin
    if (typeof window !== 'undefined' && window.location) {
      const searchParams = new URLSearchParams(window.location.search);
      const paramPortal = searchParams.get('portal');
      if (paramPortal) return paramPortal.toUpperCase();
    }

    // 3. Default: All/Multi-portal selector (Main Portal Choice Landing Page)
    return 'ALL';
  };

  const appPortalMode = getAppPortalMode(); // 'PATIENT' | 'HOSPITAL' | 'ADMIN' | 'ALL'

  // Auth View State: 'PORTAL_SELECT' | 'USER_LOGIN' | 'HOSPITAL_LOGIN' | 'ADMIN_LOGIN' | 'PATIENT_REGISTER' | 'HOSPITAL_REGISTER'
  const [authView, setAuthView] = useState(() => {
    if (appPortalMode === 'PATIENT') return 'USER_LOGIN';
    if (appPortalMode === 'HOSPITAL') return 'HOSPITAL_LOGIN';
    if (appPortalMode === 'ADMIN') return 'ADMIN_LOGIN';
    return 'PORTAL_SELECT';
  });

  const handleBackToPortals = () => {
    setAuthView('PORTAL_SELECT');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-cyan-500 selection:text-white bg-slate-50 text-slate-900">
      <div className="flex-1 flex flex-col w-full">
        <Navbar 
          authView={authView} 
          onNavigate={(view) => setAuthView(view)} 
          appPortalMode={appPortalMode} 
        />
        <Toast />

        {legalPage ? (
          <LegalPages initialPage={legalPage} onBack={() => setLegalPage(null)} />
        ) : !currentUser ? (
          <div className="flex-1 flex flex-col w-full">
            {authView === 'PORTAL_SELECT' && (
              <main className="w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-8 flex-1 flex items-center justify-center">
                <PortalSelection onSelectPortal={(view) => setAuthView(view)} />
              </main>
            )}

            {authView === 'USER_LOGIN' && (
              <div className="flex-1 w-full flex">
                <UserLogin 
                  onGoBack={handleBackToPortals}
                  onBackToPortals={handleBackToPortals} 
                  onGoToRegister={() => setAuthView('PATIENT_REGISTER')}
                  onGoToHospitalLogin={() => setAuthView('HOSPITAL_LOGIN')}
                  onGoToAdminLogin={() => setAuthView('ADMIN_LOGIN')}
                />
              </div>
            )}

            {authView === 'HOSPITAL_LOGIN' && (
              <div className="flex-1 w-full flex">
                <HospitalLogin 
                  onGoBack={handleBackToPortals} 
                  onBackToPortals={handleBackToPortals}
                  onGoToRegister={() => setAuthView('HOSPITAL_REGISTER')} 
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
                  onGoToLogin={() => setAuthView('USER_LOGIN')} 
                  onGoToHospitalRegister={() => setAuthView('HOSPITAL_REGISTER')}
                />
              </div>
            )}

            {authView === 'HOSPITAL_REGISTER' && (
              <div className="flex-1 w-full flex">
                <HospitalRegister 
                  onGoToLogin={() => setAuthView('HOSPITAL_LOGIN')} 
                  onGoToPatientRegister={() => setAuthView('PATIENT_REGISTER')}
                />
              </div>
            )}
          </div>
        ) : (
          <main className="w-full px-3 sm:px-5 md:px-6 lg:px-8 py-4 sm:py-6 flex-1 animate-fadeIn">
            {currentUser.role === 'USER' && <UserPortal />}
            {currentUser.role === 'HOSPITAL' && <HospitalPortal />}
            {currentUser.role === 'ADMIN' && <AdminPortal />}
            {currentUser.role !== 'USER' && currentUser.role !== 'HOSPITAL' && currentUser.role !== 'ADMIN' && (
              <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-3">
                <p className="font-bold text-slate-900">Account role not recognised.</p>
                <p className="text-sm text-slate-600">Please logout and login again, or contact support.</p>
                <button type="button" onClick={logout} className="px-4 py-2 bg-cyan-600 text-white rounded-xl text-sm font-bold cursor-pointer">Logout</button>
              </div>
            )}
          </main>
        )}
      </div>

      {(
        <footer className="border-t border-slate-200 bg-white/90 backdrop-blur-sm py-4 text-xs text-slate-500 w-full">
          <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="font-semibold text-slate-700">© 2026 CarePulse OP</span>
              <span className="text-slate-300">•</span>
              <span>Hospital OP Booking Platform</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600 font-medium">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Online Booking
              </span>
              <span className="hidden md:inline text-slate-400">|</span>
              <button type="button" onClick={() => setLegalPage('privacy')} className="hover:text-cyan-700 cursor-pointer font-semibold">Privacy</button>
              <button type="button" onClick={() => setLegalPage('terms')} className="hover:text-cyan-700 cursor-pointer font-semibold">Terms</button>
              <button type="button" onClick={() => setLegalPage('refund')} className="hover:text-cyan-700 cursor-pointer font-semibold">Refunds</button>
              <button type="button" onClick={() => setLegalPage('contact')} className="hover:text-cyan-700 cursor-pointer font-semibold">Contact</button>
            </div>
          </div>
        </footer>
      )}
        <BottomNav
          currentUser={currentUser}
          authView={authView}
          onNavigate={(view) => { setLegalPage(null); setAuthView(view); }}
          onLegal={(page) => setLegalPage(page)}
          onLogout={logout}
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
