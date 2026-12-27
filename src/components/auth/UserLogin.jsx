import React, { useState } from 'react';
import { useAuth, TEST_ACCOUNTS } from '../../context/AuthContext';
import {
  User, Lock, ArrowLeft, ArrowRight, Stethoscope, CheckCircle2,
  KeyRound, ShieldCheck, CalendarCheck, QrCode, Smartphone, Star,
  Eye, EyeOff, AlertCircle, Zap, FileEdit
} from 'lucide-react';
import ForgotPasswordModal from './ForgotPasswordModal';
import { isBackendConfigured } from '../../lib/supabaseClient';

export default function UserLogin({ onGoBack, onBackToPortals, onGoToRegister }) {
  const { login, ensureTestAccount } = useAuth();

  // Default to Email (Cloud / Supabase) when backend is configured; Mobile tab stays for local testing.
  const [loginMode, setLoginMode] = useState(isBackendConfigured ? 'EMAIL' : 'MOBILE'); // 'MOBILE' | 'EMAIL'
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const isEmailMode = isBackendConfigured && loginMode === 'EMAIL';

  const handleBack = () => {
    if (onBackToPortals) onBackToPortals();
    else if (onGoBack) onGoBack();
  };

  const handleModeSwitch = (mode) => {
    setLoginMode(mode);
    setPhone('');
    setPassword('');
    setFormError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (isEmailMode) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(phone.trim())) {
        setFormError('Please enter your registered email address.');
        return;
      }
      login(phone.trim(), password, { portal: 'patient', mode: 'email' });
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[6-9]/.test(cleanPhone)) {
      setFormError('Indian mobile numbers must start with 6, 7, 8, or 9.');
      return;
    }
    login(cleanPhone, password, { portal: 'patient', mode: 'local' });
  };

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(phone.trim());
  const isPhoneValid = !isEmailMode && phone.length === 10 && /^[6-9]\d{9}$/.test(phone);
  const isPhoneInvalidStart = !isEmailMode && phone.length > 0 && !/^[6-9]/.test(phone);

  return (
    <div className="min-h-[calc(100vh-65px)] flex-1 flex flex-col md:flex-row items-stretch w-full bg-white animate-fadeIn">

      {/* Left Branding Panel */}
      <div className="on-dark hidden md:flex flex-col justify-between w-[420px] lg:w-[480px] flex-shrink-0 bg-gradient-to-br from-cyan-700 via-cyan-800 to-blue-900 text-white p-10 lg:p-14 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-blue-400/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3.5 mb-10">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center backdrop-blur-sm shadow-lg">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-white font-extrabold text-xl font-outfit tracking-tight block leading-none">CarePulse OP</span>
              <span className="text-[10px] font-bold text-cyan-200 uppercase tracking-widest mt-1 block">User Portal</span>
            </div>
          </div>

          <h2 className="text-3xl lg:text-4xl font-extrabold text-white leading-[1.15] mb-3 font-outfit">
            Your Health,
            <br />
            <span className="text-cyan-200">Always First.</span>
          </h2>
          <p className="text-cyan-100/90 text-sm leading-relaxed">
            Book verified doctor OP tokens, track live consultation slots, and access downloadable digital receipts from anywhere.
          </p>
        </div>

        <div className="space-y-3 my-8 relative z-10">
          {[
            { Icon: CalendarCheck, title: 'Instant OP Token Booking', desc: 'Reserve slots and skip physical waiting lines' },
            { Icon: Smartphone, title: 'Pay-at-Counter & Demo Flow', desc: 'No PIN or card details collected inside the app' },
            { Icon: QrCode, title: 'Digital QR OP Passes', desc: 'Printable consultation receipts with token IDs' },
            { Icon: Star, title: 'Verified Specialist Reviews', desc: 'Ratings from confirmed hospital consultations' },
          ].map(({ Icon, title, desc }, i) => (
            <div key={i} className="flex items-start gap-3.5 bg-white/10 p-3.5 rounded-2xl border border-white/15 backdrop-blur-sm">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-cyan-100" />
              </div>
              <div>
                <p className="text-white font-bold text-xs">{title}</p>
                <p className="text-cyan-100/80 text-[11px] mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-cyan-100/85 border-t border-white/15 pt-4 relative z-10 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-200 shrink-0" />
          <span>CarePulse OP User Portal</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-5 sm:p-10 lg:p-16 bg-slate-50/50 relative">
        <div className="w-full max-w-md space-y-6 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.08)]">

          {/* Top Navigation */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {onGoToRegister && (
              <button
                type="button"
                onClick={onGoToRegister}
                className="text-xs font-bold text-cyan-700 hover:text-cyan-900 hover:underline cursor-pointer"
              >
                New User? Register →
              </button>
            )}
          </div>

          {/* Heading */}
          <div className="space-y-1.5">
            <div className="w-11 h-11 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center justify-center mb-2 text-cyan-700">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-outfit">User Sign In</h2>
            <p className="text-xs sm:text-sm text-slate-500">{isBackendConfigured ? 'Enter your registered email and password to continue.' : 'Enter your registered mobile number and password to continue.'}</p>
          </div>

          {formError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {isBackendConfigured && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('EMAIL')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isEmailMode
                      ? 'bg-white text-cyan-800 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Email (Cloud Account)
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('MOBILE')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    !isEmailMode
                      ? 'bg-white text-cyan-800 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mobile (Local Test)
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                {isEmailMode
                  ? 'Use Email login for real Supabase cloud accounts.'
                  : 'Mobile tab works for local/testing accounts saved on this browser.'}
              </p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-slate-700 font-semibold">{isEmailMode ? 'Email Address' : 'Mobile Number'}</label>
                {isEmailMode ? (
                  isEmailValid ? (
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Valid email
                    </span>
                  ) : null
                ) : isPhoneValid ? (
                  <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid number
                  </span>
                ) : isPhoneInvalidStart ? (
                  <span className="text-[11px] text-rose-700 font-semibold">Must start with 6–9</span>
                ) : phone.length > 0 ? (
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">{phone.length}/10</span>
                ) : null}
              </div>

              <div className="relative flex items-center">
                {!isEmailMode && (
                <div className="absolute left-3.5 flex items-center gap-1.5 text-slate-600 font-semibold text-xs select-none pointer-events-none border-r border-slate-200 pr-2.5">
                  <span className="font-mono text-slate-700">+91</span>
                </div>
                )}
                <input
                  type={isEmailMode ? 'email' : 'tel'}
                  inputMode={isEmailMode ? 'email' : 'numeric'}
                  maxLength={isEmailMode ? 120 : 10}
                  placeholder={isEmailMode ? 'you@example.com' : '9876543210'}
                  value={phone}
                  onChange={(e) => {
                    setFormError('');
                    setPhone(isEmailMode ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 10));
                  }}
                  className={`w-full bg-white border border-slate-300 rounded-xl ${isEmailMode ? 'pl-4' : 'pl-16'} pr-4 py-3 text-sm text-slate-900 font-mono tracking-wider outline-none transition-all`}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-slate-700 font-semibold">Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-xs text-cyan-700 hover:text-cyan-900 hover:underline cursor-pointer font-semibold"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-11 py-3 text-sm text-slate-900 outline-none transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-3 rounded-xl text-sm shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
            >
              Sign In to User Portal <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <ForgotPasswordModal
            isOpen={showForgotPassword}
            onClose={() => setShowForgotPassword(false)}
            role="USER"
            onPasswordResetSuccess={(resetPhone, newPwd) => {
              setPhone(resetPhone);
              setPassword(newPwd);
            }}
          />

          {!isEmailMode && (
            <div className="pt-4 border-t border-slate-100">
              <div className="bg-cyan-50/80 p-3.5 rounded-2xl border border-cyan-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-left">
                  <span className="text-xs text-cyan-900 font-bold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-cyan-700" /> User Testing Access
                  </span>
                  <span className="text-[11px] text-cyan-800/80 font-mono block mt-0.5 tabular-nums">
                    +91 {TEST_ACCOUNTS.USER.phone} · {TEST_ACCOUNTS.USER.password}
                  </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const creds = ensureTestAccount('USER', false);
                      if (creds) {
                        setFormError('');
                        setPhone(creds.phone);
                        setPassword(creds.password);
                      }
                    }}
                    className="flex-1 sm:flex-none px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer transition-all inline-flex items-center justify-center gap-1"
                  >
                    <FileEdit className="w-3.5 h-3.5" /> Fill
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      ensureTestAccount('USER', true);
                    }}
                    className="flex-1 sm:flex-none px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer transition-all inline-flex items-center justify-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5" /> Try Demo
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
