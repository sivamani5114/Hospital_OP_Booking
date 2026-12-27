import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { validateIndianMobile, validateEmail, validatePassword } from '../../utils/validation';
import { UserPlus, User, Phone, Mail, MapPin, Calendar, Lock, CheckCircle2, ShieldCheck, ArrowLeft, ArrowRight } from 'lucide-react';

export default function PatientRegister({ onGoToLogin, onGoToHospitalRegister }) {
  const { registerUser, showToast } = useAuth();

  const [patientForm, setPatientForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field] && !prev.submit) return prev;
      return { ...prev, [field]: '', submit: '' };
    });
  };

  // Handle Patient Registration Submit
  const handlePatientSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!patientForm.fullName.trim() || patientForm.fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name (at least 2 characters).';
    }
    const emailCheck = validateEmail(patientForm.email);
    if (!emailCheck.valid) {
      nextErrors.email = emailCheck.error;
    }
    const phoneCheck = validateIndianMobile(patientForm.phone);
    if (!phoneCheck.valid) {
      nextErrors.phone = phoneCheck.error;
    }
    if (!patientForm.dateOfBirth) {
      nextErrors.dateOfBirth = 'Select your date of birth.';
    }
    if (!patientForm.gender) {
      nextErrors.gender = 'Please select your gender.';
    }
    const pwCheck = validatePassword(patientForm.password);
    if (!pwCheck.valid) {
      nextErrors.password = pwCheck.error;
    }
    if (patientForm.password !== patientForm.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const result = await registerUser({
      ...patientForm,
      email: emailCheck.value,
      phone: phoneCheck.value,
    });
    if (result.success) {
      setTimeout(() => onGoToLogin(), 1500);
    } else if (result.error) {
      setErrors((prev) => ({ ...prev, submit: result.error }));
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row items-stretch w-full bg-slate-950 text-slate-100">

      {/* ═══ LEFT BRANDING PANEL (hidden on mobile) ═══ */}
      <div className="on-dark hidden lg:flex flex-col justify-between w-[380px] lg:w-[420px] flex-shrink-0 bg-gradient-to-br from-cyan-800 via-slate-900 to-blue-950 border-r border-slate-800/80 p-8 lg:p-12 relative overflow-hidden text-white">
        {/* Glow Effects */}
        <div className="absolute top-0 left-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -z-10"></div>
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10"></div>

        {/* Logo + Brand */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-white font-extrabold text-xl font-outfit tracking-tight block">CarePulse OP</span>
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">User Registration</span>
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-white leading-tight mb-3 font-outfit">
            Create Your<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
              User Account
            </span>
          </h2>
          <p className="text-slate-300 text-xs leading-relaxed">
            Get instant digital access to specialist doctors, book OP queue tokens without waiting, and download your OPD booking ticket.
          </p>
        </div>

        {/* Highlights */}
        <div className="space-y-4 my-8 relative z-10">
          {[
            { title: 'Instant OP Token Booking', desc: 'Skip long physical queues with live queue tokens' },
            { title: 'Top Hospital Doctors', desc: 'Consult verified specialist doctors across cities' },
            { title: 'SMS & WhatsApp Updates', desc: 'Real-time notifications on doctor consultation status' },
            { title: 'Digital OPD Receipts', desc: 'Instant downloadable receipts with doctor details' },
          ].map((f, i) => (
            <div key={i} className="bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800/80 backdrop-blur-sm">
              <p className="text-white font-bold text-xs">{f.title}</p>
              <p className="text-slate-400 text-[11px] font-medium">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-cyan-300/80 flex items-center gap-1.5 pt-4 border-t border-slate-800/80 relative z-10">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>User Registration</span>
        </div>
      </div>

      {/* ═══ RIGHT REGISTRATION FORM PANEL (100% True Edge to Edge) ═══ */}
      <div className="flex-1 flex flex-col w-full bg-slate-950/60">
        
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 sm:px-10 py-4 border-b border-slate-800/80 glass-panel w-full">
          <button
            type="button"
            onClick={onGoToLogin}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to User Login
          </button>
        </div>

        {/* Form Container (100% Full Width Edge to Edge Layout) */}
        <div className="flex-1 p-6 sm:p-10 lg:p-14 w-full flex flex-col justify-start">
          <div className="w-full space-y-6">
            
            {/* Title Header */}
            <div>
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-3 text-cyan-400 shadow-md">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-outfit text-white">User Account Registration</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">Please fill your official profile details.</p>
            </div>

            <form onSubmit={handlePatientSubmit} noValidate className="space-y-6 w-full">
              {errors.submit && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-semibold">
                  {errors.submit}
                </div>
              )}
              
              {/* Row 1: Full Name & Email (100% Full Width 2-Col Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">User Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Siva Kumar"
                    value={patientForm.fullName}
                    onChange={(e) => {
                      clearFieldError('fullName');
                      setPatientForm(prev => ({ ...prev, fullName: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.fullName ? 'border-rose-500' : 'border-slate-800'}`}
                  />
                  {errors.fullName && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.fullName}</p>}
                </div>

                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    placeholder="e.g. name@example.com"
                    value={patientForm.email}
                    onChange={(e) => {
                      clearFieldError('email');
                      setPatientForm(prev => ({ ...prev, email: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.email ? 'border-rose-500' : 'border-slate-800'}`}
                  />
                  {errors.email ? (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.email}</p>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-1">Use a valid email address (e.g. Gmail or Outlook) for sign in.</p>
                  )}
                </div>
              </div>

              <div className="w-full">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-slate-300 font-semibold">Mobile Number (10 Digits) *</label>
                  {patientForm.phone.length === 10 && /^[6-9]\d{9}$/.test(patientForm.phone) ? (
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Valid Mobile Number
                    </span>
                  ) : patientForm.phone.length > 0 && !/^[6-9]/.test(patientForm.phone) ? (
                    <span className="text-[10px] text-rose-400 font-bold">
                      Must start with 6, 7, 8, or 9
                    </span>
                  ) : patientForm.phone.length > 0 ? (
                    <span className="text-[10px] text-cyan-400 font-mono">
                      {patientForm.phone.length}/10 digits
                    </span>
                  ) : null}
                </div>

                <div className="flex gap-3 w-full">
                  <div className="relative flex-1 flex items-center">
                    <div className="absolute left-3.5 flex items-center gap-1 text-slate-400 font-bold text-xs select-none pointer-events-none border-r border-slate-700 pr-2.5">
                      <span></span>
                      <span className="font-mono text-slate-300">+91</span>
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9876543210"
                      value={patientForm.phone}
                      onChange={(e) => {
                        clearFieldError('phone');
                        setPatientForm(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }));
                      }}
                      className={`w-full bg-slate-900 border rounded-xl pl-20 pr-4 py-3.5 text-sm text-white font-mono tracking-wider outline-none shadow-sm ${
                        errors.phone ? 'border-rose-500' : 'border-slate-800 focus:border-cyan-500'
                      }`}
                    />
                  </div>
                </div>
                {errors.phone && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.phone}</p>}
              </div>


              {/* Row 3: DOB & Gender (100% Full Width 2-Col Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">Date of Birth *</label>
                  <input
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    min={new Date(new Date().setFullYear(new Date().getFullYear() - 120)).toISOString().split('T')[0]}
                    value={patientForm.dateOfBirth}
                    onChange={(e) => {
                      clearFieldError('dateOfBirth');
                      setPatientForm(prev => ({ ...prev, dateOfBirth: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.dateOfBirth ? 'border-rose-500' : 'border-slate-800'}`}
                  />
                  {errors.dateOfBirth && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.dateOfBirth}</p>}
                </div>
                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">Gender *</label>
                  <select
                    value={patientForm.gender}
                    onChange={(e) => {
                      clearFieldError('gender');
                      setPatientForm(prev => ({ ...prev, gender: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.gender ? 'border-rose-500' : 'border-slate-800'}`}
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.gender && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.gender}</p>}
                </div>
              </div>

              {/* Row 4: Full Address (100% Full Width) */}
              <div className="w-full">
                <label className="text-xs text-slate-300 font-semibold block mb-1.5">Full Residential Address (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Flat 201, Jubilee Hills, Hyderabad"
                  value={patientForm.address}
                  onChange={(e) => setPatientForm(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm"
                />
              </div>

              {/* Row 5: Password & Confirm Password (100% Full Width 2-Col Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">Password *</label>
                  <input
                    type="password"
                    placeholder="At least 8 chars, letter + number"
                    value={patientForm.password}
                    onChange={(e) => {
                      clearFieldError('password');
                      setPatientForm(prev => ({ ...prev, password: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.password ? 'border-rose-500' : 'border-slate-800'}`}
                  />
                  {errors.password ? (
                    <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.password}</p>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-1">Minimum 8 characters with at least one letter and one number.</p>
                  )}
                </div>
                <div className="w-full">
                  <label className="text-xs text-slate-300 font-semibold block mb-1.5">Confirm Password *</label>
                  <input
                    type="password"
                    placeholder="Re-enter password"
                    value={patientForm.confirmPassword}
                    onChange={(e) => {
                      clearFieldError('confirmPassword');
                      setPatientForm(prev => ({ ...prev, confirmPassword: e.target.value }));
                    }}
                    className={`w-full bg-slate-900 border rounded-xl p-3.5 text-sm text-white outline-none focus:border-cyan-500 shadow-sm ${errors.confirmPassword ? 'border-rose-500' : 'border-slate-800'}`}
                  />
                  {errors.confirmPassword && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.confirmPassword}</p>}
                </div>
              </div>

              {/* Submit Button (100% Full Width) */}
              <button
                type="submit"
                className={`w-full font-bold py-4 rounded-xl text-sm transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 shadow-lg ${
                  'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 active:scale-[0.98]'
                }`}
              >
                {'Complete User Registration →'}
              </button>

              {/* Bottom Login Link */}
              <div className="text-center pt-3 border-t border-slate-800/80 w-full">
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="text-xs text-slate-400 hover:text-cyan-400 font-semibold transition-colors cursor-pointer"
                >
                  Already have a user account? <span className="font-bold underline text-cyan-400">Login Here</span>
                </button>
              </div>
            </form>

          </div>
        </div>

      </div>

    </div>
  );
}
