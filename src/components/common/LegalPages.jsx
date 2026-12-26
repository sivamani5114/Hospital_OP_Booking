import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

// Draft policy pages. Marked for review: replace contact details and get
// these reviewed before real patients/payments go live.
const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'We collect the details needed to book an outpatient appointment: patient name, age, mobile number, email, selected hospital, doctor, date and time slot.',
      'Booking and account data is currently stored on this device/browser for the demo build. A production launch must move accounts, appointments and payments to a secured backend with access controls, retention rules and deletion requests.',
      'We do not sell patient data. OTP codes are never shown in logs or shared with other patients.',
      'Hospital documents and banking/tax details, where collected during hospital registration, must only be used for verification and payouts, with consent recorded and access restricted to authorised staff.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    body: [
      'CarePulse OP helps patients request outpatient appointments. The hospital/doctor may reschedule or cancel due to emergencies, leave or roster changes; patients should confirm reporting time at the hospital desk.',
      'Please arrive by the reporting time on your ticket and carry a government ID and previous reports if asked by the hospital.',
      'Do not use the service for emergencies. For a medical emergency, contact the hospital emergency desk or local emergency number immediately.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    body: [
      'Online payment in this build is simulated/demo unless a live payment gateway is connected. No real money is collected in demo mode.',
      'When live payments are enabled: cancellations before the reporting time should be refunded to the original payment method within the gateway/bank timeline shown at checkout; convenience/platform fees, if any, will be shown in the fee breakup before payment.',
      'If the hospital or doctor cancels the appointment, the consultation fee paid online should be refunded in full or rescheduled at the patient\u2019s choice.',
    ],
  },
  contact: {
    title: 'Contact & Support',
    body: [
      'For booking help, contact the hospital reception desk shown on your ticket first.',
      'Platform support email/phone: TO BE UPDATED by the CarePulse OP team before launch.',
      'Grievance contact: TO BE UPDATED (name, email and response timeline) before launch.',
    ],
  },
};

export default function LegalPages({ initialPage = 'privacy', onBack }) {
  const [page, setPage] = useState(PAGES[initialPage] ? initialPage : 'privacy');
  const current = PAGES[page];
  return (
    <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 animate-fadeIn">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800 cursor-pointer mb-5">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(PAGES).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPage(key)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer transition-all ${page === key ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-white text-slate-700 border-slate-300 hover:border-cyan-400'}`}
          >
            {p.title}
          </button>
        ))}
      </div>
      <article className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900 font-outfit">{current.title}</h1>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1 inline-block">
          Draft — review before launch
        </p>
        {current.body.map((para, i) => (
          <p key={i} className="text-sm text-slate-600 leading-relaxed">{para}</p>
        ))}
      </article>
    </main>
  );
}
