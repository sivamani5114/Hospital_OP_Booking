import React from 'react';
import { useDb } from '../../context/DbContext';
import {
  Stethoscope, User, Building2, ArrowRight, ShieldCheck, Lock,
  CheckCircle2, Clock, CalendarCheck, FileText, CreditCard, Activity
} from 'lucide-react';

export default function PortalSelection({ onSelectPortal }) {
  const { hospitals, doctors, bookings } = useDb();

  const verifiedHospitalsCount = (hospitals || []).filter(h => h.status === 'APPROVED').length;
  const activeDoctorsCount = (doctors || []).length;
  const totalBookingsCount = (bookings || []).length;

  return (
    <div className="w-full max-w-6xl mx-auto py-4 sm:py-8 lg:py-12 px-1 sm:px-4 space-y-8 sm:space-y-12 animate-fadeIn">

      {/* Hero Header */}
      <div className="text-center space-y-4 sm:space-y-5 max-w-3xl mx-auto">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="bg-cyan-50 border border-cyan-200 text-cyan-800 text-[11px] font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-700" />
            NABH Verified Healthcare Network
          </span>
          <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            256-Bit Encrypted & Role-Isolated
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 font-outfit tracking-tight leading-[1.12]">
          Seamless Hospital OP Booking,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 to-blue-700">
            Zero Waiting Queues.
          </span>
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          A unified outpatient platform connecting patients with verified specialty hospitals and real-time reception desks across India.
        </p>
      </div>

      {/* Portal Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 max-w-4xl mx-auto">

        {/* Patient Portal */}
        <button
          type="button"
          onClick={() => onSelectPortal('USER_LOGIN')}
          className="text-left bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 hover:border-cyan-400 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_18px_40px_-14px_rgba(8,145,178,0.22)] transition-all duration-200 group flex flex-col justify-between gap-6 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-cyan-50 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none transition-transform group-hover:scale-125"></div>

          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <div className="w-13 h-13 p-3.5 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform">
                <User className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold text-cyan-800 uppercase tracking-wider bg-cyan-50 px-2.5 py-1 rounded-full border border-cyan-200">
                Patient Portal
              </span>
            </div>

            <div>
              <h2 className="font-extrabold text-slate-900 text-xl sm:text-2xl font-outfit group-hover:text-cyan-800 transition-colors">
                Book an OP Appointment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Search verified doctors across 100+ cities, book instant OP tokens, pay securely online, and carry digital QR passes.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0" />
                Instant confirmed OP tokens & slot selection
              </li>
              <li className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-cyan-600 shrink-0" />
                UPI, Cards, NetBanking & Pay-at-Counter checkout
              </li>
              <li className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyan-600 shrink-0" />
                Printable QR receipts & appointment history
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-cyan-700 group-hover:text-cyan-800 relative z-10">
            <span>Continue to Patient Login</span>
            <span className="w-8 h-8 rounded-xl bg-cyan-50 group-hover:bg-cyan-600 text-cyan-700 group-hover:text-white flex items-center justify-center transition-colors">
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </button>

        {/* Hospital Desk Portal */}
        <button
          type="button"
          onClick={() => onSelectPortal('HOSPITAL_LOGIN')}
          className="text-left bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 hover:border-emerald-400 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_18px_40px_-14px_rgba(5,150,105,0.22)] transition-all duration-200 group flex flex-col justify-between gap-6 cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-50 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none transition-transform group-hover:scale-125"></div>

          <div className="space-y-4 relative z-10">
            <div className="flex items-center justify-between">
              <div className="w-13 h-13 p-3.5 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl text-white shadow-lg shadow-emerald-500/25 group-hover:scale-105 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Hospital Desk
              </span>
            </div>

            <div>
              <h2 className="font-extrabold text-slate-900 text-xl sm:text-2xl font-outfit group-hover:text-emerald-800 transition-colors">
                Manage OP Queue & Staff
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Coordinate live patient appointments, manage licensed doctor rosters, verify certificates, and export revenue reports.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 pt-1">
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                Real-time date-filtered OP appointment queue
              </li>
              <li className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-emerald-600 shrink-0" />
                Doctor schedules, fees & NMC license profiles
              </li>
              <li className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600 shrink-0" />
                CSV/PDF financial reports & instant live sync
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-emerald-700 group-hover:text-emerald-800 relative z-10">
            <span>Continue to Hospital Desk</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white flex items-center justify-center transition-colors">
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </button>
      </div>

      {/* Live Network Stats Strip */}
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4 divide-x-0 sm:divide-x divide-slate-100 text-center">
        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-outfit tabular-nums">
            {verifiedHospitalsCount}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Verified Hospitals</p>
        </div>
        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-extrabold text-cyan-700 font-outfit tabular-nums">
            {activeDoctorsCount}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Active Specialists</p>
        </div>
        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-outfit tabular-nums">
            {totalBookingsCount}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">OP Bookings Synced</p>
        </div>
        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700 font-outfit tabular-nums inline-flex items-center justify-center gap-1.5">
            <CalendarCheck className="w-6 h-6" /> 24/7
          </p>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Instant Availability</p>
        </div>
      </div>

    </div>
  );
}
