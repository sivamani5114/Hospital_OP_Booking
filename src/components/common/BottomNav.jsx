import React from 'react';
import { Home, User, Building2, HelpCircle, LogOut, LayoutDashboard } from 'lucide-react';

// Mobile app-style bottom navigation (hidden on md+ screens).
export default function BottomNav({ currentUser, authView, onNavigate, onLegal, onLogout }) {
  const item = (key, label, Icon, onClick, active) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[56px] cursor-pointer ${active ? 'text-cyan-700' : 'text-slate-500'}`}
      aria-label={label}
    >
      <Icon className="w-5 h-5" />
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 flex px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
      {!currentUser ? (
        <>
          {item('home', 'Home', Home, () => onNavigate('PORTAL_SELECT'), authView === 'PORTAL_SELECT')}
          {item('patient', 'Patient', User, () => onNavigate('USER_LOGIN'), authView === 'USER_LOGIN')}
          {item('hospital', 'Hospital', Building2, () => onNavigate('HOSPITAL_LOGIN'), authView === 'HOSPITAL_LOGIN')}
          {item('help', 'Help', HelpCircle, () => onLegal('contact'), false)}
        </>
      ) : (
        <>
          {item('portal', 'My Portal', LayoutDashboard, () => window.scrollTo({ top: 0, behavior: 'smooth' }), true)}
          {item('help', 'Help', HelpCircle, () => onLegal('contact'), false)}
          {item('logout', 'Logout', LogOut, onLogout, false)}
        </>
      )}
    </nav>
  );
}
