import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck, FileText, RefreshCw, Mail } from 'lucide-react';

const PAGES = {
  privacy: {
    title: 'Privacy Policy',
    Icon: ShieldCheck,
    sections: [
      {
        heading: 'Information We Collect',
        text: 'When you register or book an outpatient (OP) appointment on CarePulse OP, we collect your name, mobile number, email address, age, gender, selected hospital, doctor, date, and time slot. We only collect information needed to coordinate your appointment.',
      },
      {
        heading: 'How Your Data Is Used & Stored',
        text: 'Appointment details are used to issue booking passes and help the selected hospital reception desk manage its outpatient queue. We do not sell, rent, or share user data with advertisers or third-party data brokers.',
      },
      {
        heading: 'Payments & Banking Data',
        text: 'We do not store credit/debit card numbers, CVVs, UPI PINs, or bank account credentials in this application. When online payments are enabled in production, all transactions are processed directly by a certified payment gateway.',
      },
      {
        heading: 'Account & Data Deletion',
        text: 'You may update or request deletion of your profile information from your User Portal Profile page or by contacting platform support.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    Icon: FileText,
    sections: [
      {
        heading: 'Appointment Requests',
        text: 'CarePulse OP provides outpatient scheduling tools connecting users with participating hospitals. Hospitals and doctors may reschedule or cancel appointments due to emergencies, leave, or roster updates.',
      },
      {
        heading: 'Hospital Arrival & Verification',
        text: 'Please arrive at least 15 to 30 minutes before your selected slot time and carry a valid ID along with previous prescriptions or reports if requested by the hospital desk.',
      },
      {
        heading: 'Medical Emergencies',
        text: 'CarePulse OP is strictly for scheduled outpatient appointments and is not an emergency service. For urgent medical emergencies, call 108 or visit the nearest hospital emergency department immediately.',
      },
      {
        heading: 'Account Responsibilities',
        text: 'Users and hospital staff are responsible for keeping their login credentials confidential and providing accurate contact information during registration and booking.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    Icon: RefreshCw,
    sections: [
      {
        heading: 'Current Payment Mode',
        text: 'Appointments currently use Pay at Hospital Counter. No online money is collected inside the app unless a verified third-party payment gateway (such as Razorpay) is connected. Demo bookings are clearly marked as "Demo — Not Paid".',
      },
      {
        heading: 'User Cancellations',
        text: 'You may cancel a confirmed appointment directly from My OP Bookings at any time before consultation. Cancelled slots are immediately released for other users.',
      },
      {
        heading: 'Online Refunds (When Enabled)',
        text: 'Once online payments are live, eligible cancellations made before the hospital reporting time will be refunded to the original payment method within standard bank/gateway timelines (typically 5–7 business days). If a hospital cancels an appointment, the full consultation fee will be refunded or rescheduled.',
      },
    ],
  },
  contact: {
    title: 'Contact & Support',
    Icon: Mail,
    sections: [
      {
        heading: 'Hospital & Appointment Queries',
        text: 'For doctor availability, rescheduling, or arrival guidance, please contact the respective hospital reception desk listed on your OP Booking Pass.',
      },
      {
        heading: 'Platform Support',
        text: 'For technical issues, account help, or hospital onboarding inquiries, reach CarePulse OP support at support@carepulse-op.example (replace with your official business email before public launch).',
      },
      {
        heading: 'Emergency Helpline (India)',
        text: 'For medical emergencies, dial 108 immediately — do not wait for an online booking response.',
      },
    ],
  },
};

export default function LegalPages({ initialPage = 'privacy', onBack }) {
  const [page, setPage] = useState(PAGES[initialPage] ? initialPage : 'privacy');
  const current = PAGES[page];
  const { Icon } = current;

  return (
    <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 animate-fadeIn">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 cursor-pointer mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(PAGES).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPage(key)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer transition-all ${
              page === key
                ? 'bg-sky-100 text-sky-900 border-sky-200'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {p.title}
          </button>
        ))}
      </div>

      <article className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 font-outfit">{current.title}</h1>
            <p className="text-xs text-slate-500">Last updated: December 2026</p>
          </div>
        </div>

        <div className="space-y-4">
          {current.sections.map((sec, i) => (
            <section key={i} className="space-y-1">
              <h2 className="text-sm font-bold text-slate-900">{sec.heading}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{sec.text}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
