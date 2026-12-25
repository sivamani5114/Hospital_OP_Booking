import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useDb } from '../context/DbContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from './common/NotificationBell';
import { Stethoscope, LogOut, Globe, ShieldCheck } from 'lucide-react';

export default function Navbar({ authView, onNavigate, appPortalMode = 'ALL' }) {
  const { currentUser, logout } = useAuth();
  const { lastLiveSync } = useDb();
  const { language, toggleLanguage, t } = useLanguage();

  const accent =
    appPortalMode === 'HOSPITAL'
      ? { grad: 'from-emerald-500 to-teal-600 shadow-emerald-500/20', icon: 'text-emerald-600', text: 'text-emerald-600' }
      : appPortalMode === 'ADMIN'
      ? { grad: 'from-indigo-500 to-violet-600 shadow-indigo-500/20', icon: 'text-indigo-600', text: 'text-indigo-600' }
      : { grad: 'from-cyan-500 to-blue-600 shadow-cyan-500/20', icon: 'text-cyan-600', text: 'text-cyan-600' };

  const syncTitle = lastLiveSync
    ? `Live database sync active · Updated ${new Date(lastLiveSync).toLocaleTimeString('en-IN')}`
    : 'Live database sync active';

  // Logged-out Header
  if (!currentUser) {
    return (
      <header className="sticky top-0 z-40 bg-white/95 border-b border-slate-200/90 px-3 sm:px-6 lg:px-8 py-3 backdrop-blur-md shadow-[0_1px_2px_rgba(15,23,42,0.03)] w-full">
        <div className="w-full flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('PORTAL_SELECT')}
            className="flex items-center gap-3 cursor-pointer group text-left"
          >
            <div className={`h-10 w-10 rounded-xl p-0.5 bg-gradient-to-tr ${accent.grad} shadow-md group-hover:scale-105 transition-transform`}>
              <div className="h-full w-full bg-white rounded-[10px] flex items-center justify-center">
                <Stethoscope className={`w-5 h-5 ${accent.icon}`} />
              </div>
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 font-outfit tracking-tight leading-none">
                CarePulse <span className={accent.text}>OP</span>
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block font-medium mt-0.5">
                {appPortalMode === 'PATIENT'
                  ? 'Online Patient OP Booking Network'
                  : appPortalMode === 'HOSPITAL'
                  ? 'Hospital OP Queue & Doctor Management'
                  : appPortalMode === 'ADMIN'
                  ? 'Super Admin Command & Verification Center'
                  : 'Enterprise Hospital OP Booking Platform'}
              </p>
            </div>
          </button>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {authView === 'PORTAL_SELECT' && (
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('ADMIN_LOGIN')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 border border-indigo-200"
                title="Super Admin Master Control Login"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden sm:inline">Admin Console</span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleLanguage}
              title={language === 'EN' ? 'Switch to Telugu' : 'Switch to English'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 hover:bg-white hover:border-slate-300 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-700" />
              {language === 'EN' ? 'తె' : 'EN'}
            </button>
          </div>
        </div>
      </header>
    );
  }

  const roleConfig =
    currentUser.role === 'USER'
      ? { label: 'Patient', badge: 'bg-cyan-50 text-cyan-800 border-cyan-200', grad: 'from-cyan-500 to-blue-600', icon: 'text-cyan-700' }
      : currentUser.role === 'HOSPITAL'
      ? { label: 'Hospital Desk', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', grad: 'from-emerald-500 to-teal-600', icon: 'text-emerald-700' }
      : { label: 'Super Admin', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200', grad: 'from-indigo-500 to-violet-600', icon: 'text-indigo-700' };

  const userSubtitle = [currentUser.phone, currentUser.email].filter(Boolean).join(' • ');

  return (
    <header className="sticky top-0 z-40 bg-white/95 border-b border-slate-200/90 px-3 sm:px-6 lg:px-8 py-3 backdrop-blur-md shadow-[0_1px_2px_rgba(15,23,42,0.03)] w-full">
      <div className="w-full flex items-center justify-between gap-3">
        {/* Brand Logo & Role Pill */}
        <div className="flex items-center gap-3 min-w-0">
          <div className={`h-10 w-10 rounded-xl bg-gradient-to-tr ${roleConfig.grad} p-0.5 shadow-sm shrink-0`}>
            <div className="h-full w-full bg-white rounded-[10px] flex items-center justify-center">
              <Stethoscope className={`w-5 h-5 ${roleConfig.icon}`} />
            </div>
          </div>
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 font-outfit tracking-tight leading-none">
              CarePulse <span className={roleConfig.icon}>OP</span>
            </h1>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${roleConfig.badge}`}>
              {roleConfig.label}
            </span>
            <span
              title={syncTitle}
              className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Sync
            </span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <NotificationBell />

          <div className="hidden lg:flex flex-col text-right pr-2 border-r border-slate-200">
            <span className="text-xs font-bold text-slate-900 leading-tight">{currentUser.fullName}</span>
            {userSubtitle && (
              <span className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5 truncate max-w-[200px]">
                {userSubtitle}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={toggleLanguage}
            title={language === 'EN' ? 'Switch to Telugu' : 'Switch to English'}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 hover:bg-white hover:border-indigo-300 text-slate-700 hover:text-indigo-700 text-xs font-semibold transition-all cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">{language === 'EN' ? 'తె Telugu' : 'EN English'}</span>
            <span className="sm:hidden">{language === 'EN' ? 'తె' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-xs font-semibold transition-all cursor-pointer shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('logout')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
