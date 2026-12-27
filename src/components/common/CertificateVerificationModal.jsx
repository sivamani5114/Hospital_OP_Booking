import React from 'react';
import { ShieldCheck, Clock, X, Building2, Stethoscope } from 'lucide-react';

export default function CertificateVerificationModal({ isOpen, onClose, data, type = 'HOSPITAL' }) {
  if (!isOpen || !data) return null;

  const isHospital = type === 'HOSPITAL';
  const details = data.details || {};
  const isVerified = data.verified === true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex justify-between items-start border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
              isVerified ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}>
              {isHospital ? <Building2 className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 font-outfit">
                {isHospital ? 'Hospital Verification Status' : 'Doctor Verification Status'}
              </h3>
              <p className="text-xs text-slate-500">Manual administrator review status</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex items-center gap-3 p-4 rounded-2xl border ${
          isVerified ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          {isVerified ? <ShieldCheck className="w-6 h-6 shrink-0" /> : <Clock className="w-6 h-6 shrink-0" />}
          <div>
            <strong className="text-sm block">
              {isVerified ? 'Verified by Admin' : 'Pending Verification'}
            </strong>
            <span className="text-xs opacity-90">
              {details.reviewStatus || (isVerified
                ? 'Manually reviewed and approved by platform administrator.'
                : 'Awaiting manual administrator review before showing as Verified.')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">{isHospital ? 'Hospital Name' : 'Doctor Name'}</span>
            <strong className="text-slate-900 mt-0.5 block">{details.hospitalName || details.doctorName || '—'}</strong>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">{isHospital ? 'Registration No' : 'Council Reg No'}</span>
            <span className="text-slate-800 font-mono font-semibold mt-0.5 block">{details.regNumber || details.councilRegNumber || 'Not submitted'}</span>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-200 font-bold rounded-xl text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
