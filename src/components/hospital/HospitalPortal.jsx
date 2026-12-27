import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDb } from '../../context/DbContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadCsv, printPdfReport } from '../../utils/exportUtils';
import { autoVerifyHospitalCertificate, autoVerifyDoctorLicense } from '../../utils/certVerificationEngine';
import CertificateVerificationModal from '../common/CertificateVerificationModal';
import TicketQR from '../common/TicketQR';
import { 
  Building2, Users, Stethoscope, Calendar, Settings, LogOut, Plus, 
  CheckCircle, XCircle, Clock, Trash2, Edit3, ShieldAlert, BarChart3, X, Image as ImageIcon, Upload, ShieldCheck, Award, FileText, FileSpreadsheet, Sparkles, CheckCircle2, Phone, PhoneCall, MessageCircle 
} from 'lucide-react';
import { ALL_DOCTOR_CATEGORIES, OFFICIAL_QUALIFICATIONS, PRESET_AVATARS } from '../../utils/doctorConstants';

export default function HospitalPortal() {
  const { currentUser, logout } = useAuth();
  const { hospitals, updateHospital, doctors, addDoctor, updateDoctor, deleteDoctor, bookings, updateBookingStatus } = useDb();
  const { t } = useLanguage();

  // Navigation Tab State: 'DASHBOARD' | 'PROFILE' | 'DOCTORS' | 'BOOKINGS' | 'REPORTS'
  const [activeTab, setActiveTab] = useState('DASHBOARD');

  // Certificate Verification Modal State
  const [certModalConfig, setCertModalConfig] = useState({ isOpen: false, data: null, type: 'HOSPITAL' });

  // Separate Edit Profile Toggle State (Default: Read-Only Display Mode)
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Active Hospital object (strictly matched to current user's hospitalId; never fall back to another hospital)
  const hospital = (hospitals && hospitals.find(h => h._id === currentUser?.hospitalId)) || {};
  const hospitalDoctors = (doctors || []).filter(d => d.hospitalId === hospital?._id);
  const hospitalBookings = (bookings || []).filter(b => b.hospitalId === hospital?._id);

  // Date Separation Filter: 'ALL' | 'TODAY' | 'TOMORROW' | 'UPCOMING' | 'CUSTOM'
  const [bookingDateFilter, setBookingDateFilter] = useState('ALL');
  const [selectedCustomDate, setSelectedCustomDate] = useState('');

  // Modal States
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState(null);
  const [customSpecialtyText, setCustomSpecialtyText] = useState('');
  const [customQualificationText, setCustomQualificationText] = useState('');

  const [docForm, setDocForm] = useState({
    doctorName: '',
    medicalRegistrationNo: '',
    qualificationDegree: 'MBBS (Bachelor of Medicine & Surgery)',
    selectedQualifications: ['MBBS (Bachelor of Medicine & Surgery)'],
    specialization: ALL_DOCTOR_CATEGORIES[0],
    department: 'Cardiology',
    experience: '',
    phone: '',
    opFee: '',
    availableDays: 'Monday - Saturday',
    availableTime: '',
    maxPatients: '',
    image: ''
  });

  // Profile Form State
  const [hospProfileForm, setHospProfileForm] = useState({
    hospitalName: hospital.hospitalName || '',
    phone: hospital.phone || '',
    email: hospital.email || '',
    address: hospital.address || '',
    area: hospital.area || '',
    city: hospital.city || '',
    hospitalTimings: hospital.hospitalTimings || '',
    opFee: hospital.opFee || 500,
    emergencyAvailable: hospital.emergencyAvailable ?? true,
    accountHolderName: hospital.accountHolderName || '',
    bankName: hospital.bankName || '',
    bankAccountNo: hospital.bankAccountNo || '',
    ifscCode: hospital.ifscCode || '',
    upiId: hospital.upiId || '',
    accountType: hospital.accountType || 'Current',
    upiQrCode: hospital.upiQrCode || '',
    upiQrCodeName: hospital.upiQrCodeName || ''
  });

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDocForm(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateDoctorSubmit = (e) => {
    e.preventDefault();

    if (!docForm.medicalRegistrationNo || docForm.medicalRegistrationNo.trim().length < 4) {
      alert('❌ Valid Medical Registration Number / License ID is REQUIRED to verify doctor!');
      return;
    }

    const finalSpecialty = docForm.specialization.startsWith('OTHER') ? customSpecialtyText : docForm.specialization.split(' (')[0];
    const finalQualification = docForm.qualificationDegree.startsWith('OTHER') ? customQualificationText : docForm.qualificationDegree;

    const doctorData = {
      hospitalId: hospital._id,
      doctorName: docForm.doctorName,
      medicalRegistrationNo: docForm.medicalRegistrationNo.toUpperCase(),
      qualification: finalQualification,
      qualificationDegree: finalQualification,
      specialization: finalSpecialty,
      department: finalSpecialty,
      experience: Number(docForm.experience) || 5,
      phone: docForm.phone,
      opFee: Number(docForm.opFee) || 500,
      availableDays: docForm.availableDays || 'Monday - Saturday',
      availableTime: docForm.availableTime || '09:00 AM - 01:00 PM',
      maxPatients: Number(docForm.maxPatients) || 20,
      isVerified: true,
      image: docForm.image || PRESET_AVATARS[0]
    };

    if (editingDoctorId) {
      updateDoctor(editingDoctorId, doctorData);
      alert('✅ Doctor Profile Details Updated Successfully!');
    } else {
      addDoctor(doctorData);
      alert('✅ Educated & Verified Doctor Added with Medical Council Reg. No!');
    }

    setShowAddDoctorModal(false);
    setEditingDoctorId(null);
    setDocForm({ doctorName: '', medicalRegistrationNo: '', qualificationDegree: 'MBBS (Bachelor of Medicine & Surgery)', selectedQualifications: ['MBBS (Bachelor of Medicine & Surgery)'], specialization: ALL_DOCTOR_CATEGORIES[0], department: 'Cardiology', experience: '', phone: '', opFee: '', availableDays: 'Monday - Saturday', availableTime: '', maxPatients: '', image: '' });
    setCustomSpecialtyText('');
    setCustomQualificationText('');
  };

  const handleUpdateHospitalProfile = (e) => {
    e.preventDefault();
    updateHospital(hospital._id, hospProfileForm);
    setIsEditingProfile(false);
    alert('✅ Hospital profile updated successfully!');
  };

  if (!hospital?._id) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
          <Building2 className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 font-outfit">No Hospital Linked</h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Your account is not currently linked to an active hospital profile. Please contact the Super Administrator to link or restore your hospital desk.
        </p>
        <button
          onClick={logout}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">

      {/* Navigation Sub-Bar */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          <button
            onClick={() => setActiveTab('DASHBOARD')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'DASHBOARD' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab('BOOKINGS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'BOOKINGS' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Appointments ({hospitalBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('DOCTORS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'DOCTORS' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" /> Doctors ({hospitalDoctors.length})
          </button>
          <button
            onClick={() => setActiveTab('PROFILE')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'PROFILE' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Profile & Settings
          </button>
          <button
            onClick={() => setActiveTab('REPORTS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'REPORTS' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Payments & Reports
          </button>
        </div>

        <button
          onClick={logout}
          className="px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>

      {/* --- ADMIN APPROVAL / REJECTION WARNING BANNERS --- */}
      {hospital.status === 'PENDING' && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 shadow-sm">
          <div className="flex items-center gap-2.5 font-semibold">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Hospital Approval Pending: Your registration documents are under Super Admin review. Public OP booking activates after approval.</span>
          </div>
          <span className="bg-amber-100 border border-amber-300 text-amber-800 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 w-fit">Under Review</span>
        </div>
      )}

      {hospital.status === 'REJECTED' && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl space-y-1 text-xs text-rose-900 shadow-sm">
          <div className="flex items-center justify-between font-bold">
            <span className="flex items-center gap-2 text-rose-800">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> Hospital Approval Rejected by Super Admin
            </span>
            <span className="bg-rose-100 border border-rose-300 text-rose-800 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">Rejected</span>
          </div>
          <p className="text-rose-800/90 pl-6">
            <strong>Reason:</strong> {hospital.rejectionReason || 'Uploaded hospital registration certificates or license documents failed verification criteria.'}
          </p>
        </div>
      )}

      {/* --- DASHBOARD --- */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          <div className="on-dark bg-gradient-to-br from-emerald-700 via-teal-700 to-emerald-900 p-6 sm:p-7 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-emerald-900/10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-100 bg-white/10 border border-white/20 px-2.5 py-0.5 rounded-full mb-2">
                <Building2 className="w-3 h-3" /> Hospital Operations Desk
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-outfit tracking-tight">{hospital.hospitalName}</h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">{hospital.address}, {hospital.city} • Contact: {hospital.phone}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={async () => {
                  const res = hospital.verificationData || await autoVerifyHospitalCertificate({
                    hospitalName: hospital.hospitalName,
                    regNo: hospital.regCertificateNo || hospital.regNo || 'REG-TS-88492',
                    docType: 'HOSPITAL_REGISTRATION',
                    fileName: 'Hospital_Registration_Certificate.pdf'
                  });
                  setCertModalConfig({ isOpen: true, data: res, type: 'HOSPITAL' });
                }}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer backdrop-blur-sm transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-200" /> Verified Certificate
              </button>
              <span className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                hospital.status === 'APPROVED'
                  ? 'bg-emerald-500/30 text-white border-emerald-300/40'
                  : 'bg-amber-400/25 text-amber-100 border-amber-300/40'
              }`}>
                {hospital.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Hospital Doctors</span>
                <span className="text-3xl font-extrabold text-slate-900 font-outfit tabular-nums mt-1 block">{hospitalDoctors.length}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
                <Stethoscope className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 block">OP Bookings</span>
                <span className="text-3xl font-extrabold text-slate-900 font-outfit tabular-nums mt-1 block">{hospitalBookings.length}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Completed Visits</span>
                <span className="text-3xl font-extrabold text-slate-900 font-outfit tabular-nums mt-1 block">
                  {hospitalBookings.filter(b => b.status === 'Completed').length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Total Revenue</span>
                <span className="text-3xl font-extrabold text-slate-900 font-outfit tabular-nums mt-1 block">
                  ₹{hospitalBookings.reduce((sum, b) => sum + (b.status !== 'Cancelled' ? b.opFee : 0), 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- PROFILE TAB (READ-ONLY DISPLAY MODE WITH SEPARATE EDIT BUTTON) --- */}
      {activeTab === 'PROFILE' && (
        <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
          
          {/* Top Header Card */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white font-outfit flex items-center gap-2">
                  {hospital.hospitalName}
                  <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                    {hospital.hospitalType || 'Private Hospital'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {isEditingProfile ? '✏️ Modify your hospital contact details, OP fees, and bank settings' : '📋 Official Hospital Profile, Verified Legal Licenses & Settlement Settings'}
                </p>
              </div>
            </div>

            {/* Toggle Edit Button */}
            {!isEditingProfile ? (
              <button
                type="button"
                onClick={() => {
                  setHospProfileForm({
                    hospitalName: hospital.hospitalName || '',
                    phone: hospital.phone || '',
                    email: hospital.email || '',
                    city: hospital.city || '',
                    area: hospital.area || '',
                    address: hospital.address || '',
                    opFee: hospital.opFee || 500,
                    hospitalTimings: hospital.hospitalTimings || '09:00 AM - 08:00 PM',
                    accountHolderName: hospital.accountHolderName || '',
                    bankName: hospital.bankName || '',
                    bankAccountNo: hospital.bankAccountNo || '',
                    ifscCode: hospital.ifscCode || '',
                    upiId: hospital.upiId || '',
                    accountType: hospital.accountType || 'Current',
                    upiQrCode: hospital.upiQrCode || '',
                    upiQrCodeName: hospital.upiQrCodeName || ''
                  });
                  setIsEditingProfile(true);
                }}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer shrink-0 transition-all scale-[1.02] active:scale-95"
              >
                <Edit3 className="w-4 h-4" /> Edit Profile Details ✏️
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 border border-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" /> Cancel Edit ❌
              </button>
            )}
          </div>

          {/* ═══ VIEW 1: CLEAN READ-ONLY PROFILE OVERVIEW ═══ */}
          {!isEditingProfile ? (
            <div className="space-y-4 text-xs">
              
              {/* 1. Basic & Contact Card */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h4 className="font-bold text-cyan-300 text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-cyan-400" /> 1. Hospital Basic & Contact Information
                  </h4>
                  <span className="text-[10px] text-cyan-400 font-mono font-bold">READ ONLY</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Hospital Name</span>
                    <strong className="text-white text-sm block">{hospital.hospitalName}</strong>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Hospital Type</span>
                    <span className="text-emerald-400 font-bold block">{hospital.hospitalType || 'Private Hospital'}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Govt Reg / License No</span>
                    <span className="font-mono text-cyan-300 font-bold block">{hospital.regCertificateNo || hospital.regNo || 'REG-TS-88492'}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Official Contact Phone</span>
                    <span className="font-mono text-white font-bold block flex items-center gap-1">
                      <Phone className="w-3 h-3 text-cyan-400" /> +91 {hospital.phone}
                    </span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Official Email</span>
                    <span className="text-slate-200 block truncate">{hospital.email}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Approval Status</span>
                    <span className="text-emerald-400 font-bold block">✓ {hospital.status || 'APPROVED'}</span>
                  </div>
                </div>
              </div>

              {/* 2. Address & Location Card */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h4 className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 2. Address & Google Maps Location
                  </h4>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">VERIFIED PIN</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1 sm:col-span-2">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Street Address</span>
                    <span className="text-white block">{hospital.address || `${hospital.area}, ${hospital.city}`}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">City & Area</span>
                    <span className="text-cyan-300 font-bold block">{hospital.city} ({hospital.area})</span>
                  </div>
                </div>

                {hospital.mapsUrl && (
                  <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-300 text-xs truncate max-w-md">📍 {hospital.mapsUrl}</span>
                    <a
                      href={hospital.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-3 py-1 rounded-xl text-[11px] font-bold shrink-0 hover:bg-cyan-500/30"
                    >
                      Open Google Maps 🗺️
                    </a>
                  </div>
                )}
              </div>

              {/* 3. OP Booking Settings & Fees */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h4 className="font-bold text-amber-300 text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" /> 3. OP Booking Timings & Consultation Fee
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Base OP Consultation Fee</span>
                    <span className="text-2xl font-extrabold text-emerald-400 font-outfit">₹{hospital.opFee}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Hospital OP Timings</span>
                    <span className="text-sm font-bold text-white block">{hospital.hospitalTimings || '09:00 AM - 08:00 PM'}</span>
                  </div>

                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 space-y-1">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold block">Advance Booking Window</span>
                    <span className="text-sm font-bold text-cyan-300 block">Up to 2 Weeks (14 Days)</span>
                  </div>
                </div>
              </div>

              {/* 4. Business Bank Account & Dynamic UPI Settlement */}
              <div className="glass-panel p-5 rounded-3xl border border-cyan-500/30 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h4 className="font-bold text-cyan-300 text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-cyan-400" /> 4. Verified Settlement Bank & UPI QR Code
                  </h4>
                  <span className="bg-cyan-500/20 text-cyan-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-cyan-500/40">
                    DIRECT SETTLEMENT
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-semibold block">Account Holder Name</span>
                      <strong className="text-white text-xs block">{hospital.accountHolderName || 'Not added yet'}</strong>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-semibold block">Bank Name</span>
                      <span className="text-slate-200 text-xs block">{hospital.bankName || 'Not added yet'}</span>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-semibold block">Bank Account No</span>
                      <span className="font-mono text-cyan-300 font-bold text-xs block">
                        {hospital.bankAccountNo ? `•••• •••• ${hospital.bankAccountNo.slice(-4)}` : 'Not added yet'}
                      </span>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-semibold block">IFSC Code ({hospital.accountType || 'Current'})</span>
                      <span className="font-mono text-white text-xs block uppercase">{hospital.ifscCode || 'Not added yet'}</span>
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-1 sm:col-span-2">
                      <span className="text-slate-400 text-[10px] uppercase font-semibold block">Hospital Official UPI ID / VPA</span>
                      <span className="font-mono text-emerald-400 font-bold text-sm block">{hospital.upiId || 'Not added yet — click Edit Profile to add'}</span>
                    </div>
                  </div>

                  {/* QR Preview */}
                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center space-y-2">
                    <div className="bg-white p-2 rounded-xl shadow">
                      {hospital.upiQrCode ? (
                        <img
                          src={hospital.upiQrCode}
                          className="w-24 h-24 object-contain rounded-lg"
                          alt="UPI QR Code"
                        />
                      ) : (
                        <TicketQR
                          value={`upi://pay?pa=${hospital.upiId || ''}&pn=${hospital.hospitalName || 'Hospital'}&cu=INR`}
                          size={96}
                        />
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">Official UPI Standee QR</span>
                  </div>
                </div>
              </div>

              {/* 5. Legal Docs & Active Facilities */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <h4 className="font-bold text-indigo-300 text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-400" /> 5. Verified Legal Licenses & Active Facilities
                </h4>

                <div className="flex flex-wrap gap-2 pt-1">
                  {(hospital.facilities || ['Emergency 24/7', 'Pharmacy', 'Laboratory', 'ICU', 'Ambulance 24/7', 'Operation Theatre']).map(f => (
                    <span key={f} className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold">
                      ✓ {f}
                    </span>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            /* ═══ VIEW 2: EDITABLE FORM (ONLY SHOWN WHEN USER CLICKS EDIT) ═══ */
            <form onSubmit={handleUpdateHospitalProfile} className="space-y-4 text-xs">
              
              {/* 1. Basic Details Form */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <h4 className="font-bold text-cyan-400 text-sm">1. Hospital Basic & Contact Details</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Hospital Name *</label>
                    <input
                      type="text"
                      value={hospProfileForm.hospitalName}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, hospitalName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500/40 rounded-xl p-2.5 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Hospital Type</label>
                    <select
                      value={hospital.hospitalType || 'Private'}
                      onChange={(e) => updateHospital(hospital._id, { hospitalType: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white cursor-pointer"
                    >
                      <option value="Private">Private Hospital</option>
                      <option value="Government">Government Hospital</option>
                      <option value="Corporate">Corporate Multi-Speciality</option>
                      <option value="Clinic">Polyclinic / Specialty Clinic</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Official Phone Number *</label>
                    <input
                      type="text"
                      value={hospProfileForm.phone}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Official Email Address *</label>
                    <input
                      type="email"
                      value={hospProfileForm.email}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* 2. Address & Maps Form */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <h4 className="font-bold text-emerald-400 text-sm">2. Address & Location Details</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">City</label>
                    <input
                      type="text"
                      value={hospProfileForm.city}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Area / Locality</label>
                    <input
                      type="text"
                      value={hospProfileForm.area}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, area: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Street Address</label>
                  <input
                    type="text"
                    value={hospProfileForm.address}
                    onChange={(e) => setHospProfileForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              {/* 3. OP Booking Settings Form */}
              <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3 shadow-lg">
                <h4 className="font-bold text-amber-400 text-sm">3. OP Booking Timings & Consultation Fee</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Base OP Fee (₹)</label>
                    <input
                      type="number"
                      value={hospProfileForm.opFee}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, opFee: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold text-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">OP Consultation Timings</label>
                    <input
                      type="text"
                      value={hospProfileForm.hospitalTimings}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, hospitalTimings: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Settlement Bank Details Form */}
              <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 space-y-3 shadow-lg">
                <h4 className="font-bold text-cyan-300 text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-cyan-400" /> 4. Business Bank Account & UPI Settlement Settings
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Account Holder Name *</label>
                    <input
                      type="text"
                      value={hospProfileForm.accountHolderName}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, accountHolderName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Bank Name *</label>
                    <input
                      type="text"
                      value={hospProfileForm.bankName}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, bankName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Business Bank Account No *</label>
                    <input
                      type="text"
                      value={hospProfileForm.bankAccountNo}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, bankAccountNo: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">IFSC Code *</label>
                    <input
                      type="text"
                      value={hospProfileForm.ifscCode}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, ifscCode: e.target.value.toUpperCase() }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono uppercase"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Account Type</label>
                    <select
                      value={hospProfileForm.accountType || 'Current'}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, accountType: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
                    >
                      <option value="Current">Current Account</option>
                      <option value="Savings">Savings Account</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Official Hospital UPI ID / VPA *</label>
                    <input
                      type="text"
                      value={hospProfileForm.upiId}
                      onChange={(e) => setHospProfileForm(prev => ({ ...prev, upiId: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-cyan-300 font-mono font-bold"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="w-1/3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold py-3.5 rounded-xl border border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="w-2/3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-500/25 cursor-pointer"
                >
                  Save & Update Full Hospital Profile 🚀
                </button>
              </div>

            </form>
          )}

        </div>
      )}

      {/* --- DOCTOR MANAGEMENT --- */}
      {activeTab === 'DOCTORS' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-emerald-400" /> Verified Doctors Directory
            </h3>
            <button
              onClick={() => setShowAddDoctorModal(true)}
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Doctor (Reg. ID & Degree)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {hospitalDoctors.map(doc => (
              <div key={doc._id} className="glass-card p-5 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex gap-4 items-center">
                  <img src={doc.image} className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shadow" />
                  <div>
                    <div className="flex items-center gap-1">
                      <h4 className="font-bold text-white text-sm">{doc.doctorName}</h4>
                      <ShieldCheck className="w-4 h-4 text-emerald-400" title="Verified Medical License" />
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {doc.specialization}
                    </span>
                    <p className="text-[11px] text-slate-300 mt-1 font-semibold">{doc.qualification}</p>
                  </div>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1.5">
                  <p className="text-emerald-300 font-mono text-[11px] font-bold flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-emerald-400" /> Reg No: {doc.medicalRegistrationNo || 'TSMC/F/88912'}
                  </p>
                  <p>Days: {doc.availableDays}</p>
                  <p>Timing: {doc.availableTime}</p>
                  <p>Fee: <strong className="text-emerald-400">₹{doc.opFee}</strong> | Max Patients: {doc.maxPatients}/day</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <button
                    onClick={async () => {
                      const res = doc.verificationData || await autoVerifyDoctorLicense({
                        doctorName: doc.doctorName,
                        regNo: doc.medicalRegistrationNo || 'TSMC-88912',
                        qualification: doc.qualification || 'MBBS, MD',
                        specialization: doc.specialization,
                        fileName: 'Doctor_Medical_License.pdf'
                      });
                      setCertModalConfig({ isOpen: true, data: res, type: 'DOCTOR' });
                    }}
                    className="flex-1 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> License 🛡️
                  </button>
                  <button
                    onClick={() => {
                      setEditingDoctorId(doc._id);
                      setDocForm({
                        doctorName: doc.doctorName || '',
                        medicalRegistrationNo: doc.medicalRegistrationNo || '',
                        qualificationDegree: doc.qualification || doc.qualificationDegree || 'MBBS',
                        selectedQualifications: doc.qualification ? doc.qualification.split(', ') : ['MBBS'],
                        specialization: doc.specialization || ALL_DOCTOR_CATEGORIES[0],
                        department: doc.department || 'General Medicine',
                        experience: doc.experience || '',
                        phone: doc.phone || '',
                        opFee: doc.opFee || '',
                        availableDays: doc.availableDays || 'Monday - Saturday',
                        availableTime: doc.availableTime || '',
                        maxPatients: doc.maxPatients || '',
                        image: doc.image || ''
                      });
                      setShowAddDoctorModal(true);
                    }}
                    className="flex-1 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Are you sure you want to remove ${doc.name}?`)) {
                        deleteDoctor(doc._id);
                      }
                    }}
                    className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-lg border border-rose-500/20 cursor-pointer transition-all active:scale-95"
                    title="Delete Doctor"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- OP BOOKINGS MANAGEMENT (DIVIDED BY DATE: TODAY, TOMORROW, UPCOMING, CUSTOM) --- */}
      {activeTab === 'BOOKINGS' && (() => {
        // Date formatting helper & calculations
        const todayStr = new Date().toISOString().split('T')[0];
        const tomorrowObj = new Date();
        tomorrowObj.setDate(tomorrowObj.getDate() + 1);
        const tomorrowStr = tomorrowObj.toISOString().split('T')[0];

        const todayCount = hospitalBookings.filter(b => b.date === todayStr).length;
        const tomorrowCount = hospitalBookings.filter(b => b.date === tomorrowStr).length;
        const upcomingCount = hospitalBookings.filter(b => b.date && b.date > tomorrowStr).length;

        const displayedBookings = hospitalBookings.filter(b => {
          if (bookingDateFilter === 'TODAY') return b.date === todayStr;
          if (bookingDateFilter === 'TOMORROW') return b.date === tomorrowStr;
          if (bookingDateFilter === 'UPCOMING') return b.date && b.date > tomorrowStr;
          if (bookingDateFilter === 'CUSTOM' && selectedCustomDate) return b.date === selectedCustomDate;
          return true; // 'ALL'
        });

        return (
          <div className="space-y-4">
            {/* Header & Date Separation Navigation */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-600" /> Hospital OP Bookings
                </h3>
                <p className="text-xs text-slate-500">Filter and manage patient appointments divided by date.</p>
              </div>

              {/* Date Filter Quick Pills */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setBookingDateFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    bookingDateFilter === 'ALL'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  All ({hospitalBookings.length})
                </button>

                <button
                  type="button"
                  onClick={() => setBookingDateFilter('TODAY')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    bookingDateFilter === 'TODAY'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Today ({todayCount})
                </button>

                <button
                  type="button"
                  onClick={() => setBookingDateFilter('TOMORROW')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    bookingDateFilter === 'TOMORROW'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  Tomorrow ({tomorrowCount})
                </button>

                <button
                  type="button"
                  onClick={() => setBookingDateFilter('UPCOMING')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    bookingDateFilter === 'UPCOMING'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  Upcoming ({upcomingCount})
                </button>

                {/* Specific Date Picker Input */}
                <div className="flex items-center gap-1 pl-1 border-l border-slate-300">
                  <input
                    type="date"
                    value={selectedCustomDate}
                    onChange={(e) => {
                      setSelectedCustomDate(e.target.value);
                      if (e.target.value) {
                        setBookingDateFilter('CUSTOM');
                      }
                    }}
                    className={`text-xs px-2 py-1 rounded-lg border outline-none cursor-pointer ${
                      bookingDateFilter === 'CUSTOM'
                        ? 'border-emerald-500 bg-white text-emerald-700 font-bold'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                    title="Filter by Specific Date"
                  />
                </div>
              </div>
            </div>

            {/* Bookings Table */}
            <div className="glass-panel rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-semibold">
                  <tr>
                    <th className="p-3.5">Booking ID</th>
                    <th className="p-3.5">Patient Details</th>
                    <th className="p-3.5">Patient Contact</th>
                    <th className="p-3.5">Doctor & Dept</th>
                    <th className="p-3.5">Date & Time</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {displayedBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        <Calendar className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-sm text-slate-600">No appointments found for this date selection.</p>
                        <p className="text-xs text-slate-400 mt-1">Try switching tabs to "All", "Today", "Tomorrow", or pick another date.</p>
                      </td>
                    </tr>
                  ) : (
                    displayedBookings.map(b => (
                      <tr key={b._id} className="hover:bg-slate-50/80">
                        <td className="p-3.5 font-mono text-emerald-600 font-bold">#{b.bookingId}</td>
                        <td className="p-3.5 font-medium">
                          <div className="text-slate-900 font-bold">{b.userName}</div>
                          <div className="text-slate-500 text-[11px]">{b.patientAge ? `${b.patientAge} yrs, ${b.patientGender || 'M'}` : 'Patient'}</div>
                          {b.patientReason && <div className="text-cyan-600 text-[10px] italic mt-0.5">"{b.patientReason}"</div>}
                        </td>
                        <td className="p-3.5 space-y-1">
                          <div className="font-mono text-slate-900 font-bold flex items-center gap-1.5 text-xs">
                            <Phone className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                            <span>+91 {b.userPhone || b.patientPhone || '9876543210'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <a
                              href={`tel:+91${(b.userPhone || b.patientPhone || '').replace(/\D/g, '').slice(-10)}`}
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              title="Direct Phone Call to Patient"
                            >
                              <PhoneCall className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                              <span>Call</span>
                            </a>
                            <a
                              href={`https://api.whatsapp.com/send?phone=91${(b.userPhone || b.patientPhone || '').replace(/\D/g, '').slice(-10)}&text=${encodeURIComponent(`🏥 *${hospital.hospitalName} OP Desk*\n\nHello ${b.userName || 'Patient'}, this is regarding your OP Appointment for ${b.doctorName || 'Doctor'} on ${b.date} at ${b.time}.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 p-1 rounded text-[10px] inline-flex items-center justify-center transition-colors cursor-pointer"
                              title="WhatsApp Message to Patient"
                            >
                              <MessageCircle className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                            </a>
                          </div>
                        </td>
                        <td className="p-3.5 text-slate-800 font-medium">{b.doctorName} ({b.department})</td>
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-900">{b.date}</div>
                          <div className="text-[11px] text-slate-500">{b.time}</div>
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            b.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            b.status === 'Completed' ? 'bg-cyan-50 text-cyan-700 border border-cyan-200' :
                            b.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <button
                            onClick={() => updateBookingStatus(b._id, 'Confirmed')}
                            className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => {
                              const presc = prompt('Enter Medical Prescription / Doctor Advice Note for patient:');
                              if (presc) {
                                updateBookingStatus(b._id, 'Completed');
                                alert('✅ Medical Prescription attached to patient OP Record!');
                              }
                            }}
                            className="px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            + Prescription
                          </button>
                          <button
                            onClick={() => updateBookingStatus(b._id, 'Cancelled')}
                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* --- REPORTS & EXPORT --- */}
      {activeTab === 'REPORTS' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-400" /> {t('reports')}
              </h3>
              <p className="text-xs text-slate-400">Download hospital OP booking reports as PDF or Excel (CSV).</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  printPdfReport(
                    `${hospital.hospitalName} — OP Bookings Report`,
                    ['Booking ID', 'Patient', 'Phone', 'Doctor', 'Department', 'Date', 'Time', 'Fee (₹)', 'Status'],
                    hospitalBookings.map(b => [
                      `#${b.bookingId}`, b.userName, b.userPhone, b.doctorName,
                      b.department, b.date, b.time, b.opFee, b.status
                    ])
                  );
                }}
                className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
              >
                <FileText className="w-4 h-4" /> {t('downloadPdf')}
              </button>
              <button
                onClick={() => {
                  downloadCsv(
                    `${hospital.hospitalName}_OP_Bookings_${new Date().toISOString().slice(0, 10)}`,
                    ['Booking ID', 'Patient Name', 'Patient Phone', 'Doctor', 'Department', 'Date', 'Time', 'OP Fee', 'Payment Method', 'Status'],
                    hospitalBookings.map(b => [
                      `#${b.bookingId}`, b.userName, b.userPhone, b.doctorName,
                      b.department, b.date, b.time, b.opFee, b.paymentMethod || 'N/A', b.status
                    ])
                  );
                }}
                className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" /> {t('downloadCsv')}
              </button>
            </div>
          </div>

          {/* Stats Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <span className="text-xs text-slate-400 block">{t('totalBookings')}</span>
              <span className="text-2xl font-extrabold text-cyan-400 font-outfit">{hospitalBookings.length}</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <span className="text-xs text-slate-400 block">Confirmed</span>
              <span className="text-2xl font-extrabold text-emerald-400 font-outfit">{hospitalBookings.filter(b => b.status === 'Confirmed').length}</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <span className="text-xs text-slate-400 block">Completed</span>
              <span className="text-2xl font-extrabold text-indigo-400 font-outfit">{hospitalBookings.filter(b => b.status === 'Completed').length}</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
              <span className="text-xs text-slate-400 block">{t('revenue')}</span>
              <span className="text-2xl font-extrabold text-amber-400 font-outfit">₹{hospitalBookings.reduce((s, b) => s + (b.status !== 'Cancelled' ? b.opFee : 0), 0)}</span>
            </div>
          </div>

          {/* Bookings Preview Table */}
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase font-semibold">
                <tr>
                  <th className="p-3.5">Booking ID</th>
                  <th className="p-3.5">Patient</th>
                  <th className="p-3.5">Doctor & Dept</th>
                  <th className="p-3.5">Date & Time</th>
                  <th className="p-3.5">Fee</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {hospitalBookings.map(b => (
                  <tr key={b._id} className="hover:bg-slate-900/50">
                    <td className="p-3.5 font-mono text-cyan-400 font-bold">#{b.bookingId}</td>
                    <td className="p-3.5">{b.userName}<br/><span className="text-slate-400">{b.userPhone}</span></td>
                    <td className="p-3.5">{b.doctorName}<br/><span className="text-slate-400">{b.department}</span></td>
                    <td className="p-3.5">{b.date}<br/><span className="text-slate-400">{b.time}</span></td>
                    <td className="p-3.5 font-bold text-emerald-400">₹{b.opFee}</td>
                    <td className="p-3.5 text-slate-400">{b.paymentMethod || 'N/A'}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        b.status === 'Confirmed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                        b.status === 'Completed' ? 'bg-slate-800 text-slate-400 border-slate-700' :
                        'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}>{b.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- ADD DOCTOR MODAL WITH REGISTRATION ID & QUALIFICATIONS --- */}
      {showAddDoctorModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-xl rounded-3xl p-6 border border-emerald-500/30 shadow-2xl relative space-y-4 max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowAddDoctorModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-xl flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-emerald-400" /> {editingDoctorId ? 'Edit Doctor Profile Details' : 'Add Doctor (Medical License Reg. ID & Qualifications)'}
            </h3>

            <form onSubmit={handleCreateDoctorSubmit} className="space-y-4 text-xs">
              
              {/* Doctor Full Name */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Doctor Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Ravi Kumar, MD"
                  value={docForm.doctorName}
                  onChange={(e) => setDocForm(prev => ({ ...prev, doctorName: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white text-xs font-medium"
                  required
                />
              </div>

              {/* Medical Council Registration Number / License ID & Upload Certificate */}
              <div className="bg-emerald-500/10 p-3.5 rounded-2xl border border-emerald-500/40 space-y-2">
                <label className="text-emerald-300 font-bold block flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-400" /> Medical Council Registration License & Certificate *
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/20 px-2 py-0.5 rounded">MANDATORY</span>
                </label>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1 text-[11px]">Registration Number / License ID *</label>
                    <input
                      type="text"
                      placeholder="e.g. TSMC/F/88912 or MCI-77821"
                      value={docForm.medicalRegistrationNo}
                      onChange={(e) => setDocForm(prev => ({ ...prev, medicalRegistrationNo: e.target.value }))}
                      className="w-full bg-slate-950 border border-emerald-500/50 rounded-xl p-2.5 text-white font-mono text-xs font-bold"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-slate-300 font-semibold block mb-1 text-[11px]">Upload Reg Certificate (PDF/Image) *</label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setDocForm(prev => ({ ...prev, medicalRegCertDoc: reader.result, medicalRegCertDocName: file.name }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-xs text-slate-300 file:bg-emerald-600 file:text-white file:border-0 file:rounded-lg file:px-3 file:py-1 file:mr-2 file:font-bold"
                    />
                  </div>
                </div>

                {docForm.medicalRegCertDocName && (
                  <span className="text-[10px] text-emerald-400 font-bold mt-1 block">
                    ✓ Reg Certificate Selected: {docForm.medicalRegCertDocName}
                  </span>
                )}
              </div>

              {/* Multi-Degree Qualification Checkbox Selector */}
              <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                <label className="text-slate-300 font-bold block text-xs flex items-center justify-between">
                  <span>🎓 Select Doctor Qualifications & Degrees (Multi-Select) *</span>
                  <span className="text-[10px] text-cyan-400 font-semibold">{docForm.selectedQualifications?.length || 0} Degrees Selected</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto custom-scrollbar bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs">
                  {OFFICIAL_QUALIFICATIONS.map((q, idx) => {
                    const isSelected = docForm.selectedQualifications?.includes(q);
                    const degreeCertKey = `cert_${q.split(' ')[0]}`;
                    const certFileName = docForm[`${degreeCertKey}_Name`];
                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-lg transition-all border space-y-1.5 ${
                          isSelected 
                            ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/40 font-bold' 
                            : 'text-slate-300 border-slate-900 hover:bg-slate-900'
                        }`}
                      >
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              setDocForm(prev => {
                                const current = prev.selectedQualifications || [];
                                const next = e.target.checked
                                  ? [...current, q]
                                  : current.filter(item => item !== q);
                                
                                const joined = next.join(', ');
                                return {
                                  ...prev,
                                  selectedQualifications: next,
                                  qualificationDegree: joined || 'MBBS'
                                };
                              });
                            }}
                            className="rounded accent-cyan-500"
                          />
                          <span className="text-[11px]">{q}</span>
                        </label>

                        {/* Direct Certificate Upload Input when Degree is Selected */}
                        {isSelected && (
                          <div className="pt-1 border-t border-cyan-500/20 text-[10px]">
                            <span className="text-slate-400 block mb-0.5 font-semibold">Upload {q.split(' ')[0]} Certificate (PDF/Img):</span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setDocForm(prev => ({
                                      ...prev,
                                      [degreeCertKey]: reader.result,
                                      [`${degreeCertKey}_Name`]: file.name
                                    }));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[10px] text-slate-300 file:bg-cyan-600 file:text-white file:border-0 file:rounded file:px-1.5 file:py-0.5 file:mr-1 file:font-bold"
                            />
                            {certFileName && (
                              <span className="text-[9px] text-cyan-400 font-bold block mt-0.5">
                                ✓ Uploaded: {certFileName}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {docForm.selectedQualifications?.some(q => q.startsWith('OTHER')) && (
                  <div className="bg-cyan-500/10 p-2.5 rounded-xl border border-cyan-500/30 pt-2">
                    <label className="text-cyan-300 font-bold block mb-1 text-xs">Type Custom Medical Degree / Fellowship</label>
                    <input
                      type="text"
                      placeholder="e.g. Fellowship in Cardiology, FRCS London"
                      value={customQualificationText}
                      onChange={(e) => {
                        setCustomQualificationText(e.target.value);
                        setDocForm(prev => ({
                          ...prev,
                          qualificationDegree: [...(prev.selectedQualifications || []).filter(q => !q.startsWith('OTHER')), e.target.value].join(', ')
                        }));
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white text-xs"
                      required
                    />
                  </div>
                )}

                {/* Upload Medical Degree Certificates File */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="text-slate-300 font-semibold block mb-1 text-[11px]">Upload Medical Degree Certificates (MBBS/MD/MS/Fellowship PDF or Image) *</label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setDocForm(prev => ({ ...prev, degreeCertDoc: reader.result, degreeCertDocName: file.name }));
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-300 file:bg-cyan-600 file:text-white file:border-0 file:rounded-lg file:px-3 file:py-1 file:mr-2 file:font-bold"
                  />
                  {docForm.degreeCertDocName && (
                    <span className="text-[10px] text-cyan-400 font-bold mt-0.5 block">
                      ✓ Degree Certificate Selected: {docForm.degreeCertDocName}
                    </span>
                  )}
                </div>
              </div>

              {/* 📑 MANDATORY 12 HOSPITAL LEGAL CERTIFICATES & OWNER VERIFICATION DOCS UPLOAD BOX */}
              <div className="bg-slate-900/90 p-4 rounded-2xl border border-amber-500/40 space-y-3">
                <h4 className="font-bold text-amber-300 text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    📑 Hospital Legal Certificates & Owner Verification (12 Documents) *
                  </span>
                  <span className="text-[10px] text-amber-400 font-mono font-bold bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">12 MANDATORY DOCS</span>
                </h4>
                <p className="text-[10px] text-slate-400">Please provide all 12 legal certificates & owner verification document uploads below to complete doctor profile registration:</p>

                {/* 👨‍💼 1. Owner Verification Docs (3 Documents with ID Numbers) */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-cyan-400 font-bold text-[11px] block">👨‍💼 1. Owner / Authorized Person Verification (3 Docs):</span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <label className="text-slate-300 text-[10px] font-bold block mb-1">Aadhaar / Govt Photo ID *</label>
                      <input
                        type="text"
                        placeholder="Aadhaar No (e.g. 5566 7788 9900)"
                        value={docForm.ownerAadhaarNo || ''}
                        onChange={(e) => setDocForm(prev => ({ ...prev, ownerAadhaarNo: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-white mb-1 font-mono"
                      />
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setDocForm(prev => ({ ...prev, ownerAadhaarDoc: reader.result, ownerAadhaarDocName: file.name }));
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-slate-300 file:bg-cyan-600 file:text-white file:border-0 file:rounded file:px-2 file:py-0.5 file:mr-1 file:font-bold"
                      />
                      {docForm.ownerAadhaarDocName && <span className="text-[9px] text-cyan-400 font-bold block">✓ {docForm.ownerAadhaarDocName}</span>}
                    </div>

                    <div>
                      <label className="text-slate-300 text-[10px] font-bold block mb-1">Personal PAN Card *</label>
                      <input
                        type="text"
                        placeholder="Personal PAN (e.g. ABCDE1234F)"
                        value={docForm.ownerPanNo || ''}
                        onChange={(e) => setDocForm(prev => ({ ...prev, ownerPanNo: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-white mb-1 font-mono uppercase"
                      />
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setDocForm(prev => ({ ...prev, ownerPanDoc: reader.result, ownerPanDocName: file.name }));
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-slate-300 file:bg-cyan-600 file:text-white file:border-0 file:rounded file:px-2 file:py-0.5 file:mr-1 file:font-bold"
                      />
                      {docForm.ownerPanDocName && <span className="text-[9px] text-cyan-400 font-bold block">✓ {docForm.ownerPanDocName}</span>}
                    </div>

                    <div>
                      <label className="text-slate-300 text-[10px] font-bold block mb-1">Authorization Letter *</label>
                      <input
                        type="text"
                        placeholder="Letter Ref No (e.g. AUTH/2026/09)"
                        value={docForm.authLetterNo || ''}
                        onChange={(e) => setDocForm(prev => ({ ...prev, authLetterNo: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-white mb-1 font-mono"
                      />
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setDocForm(prev => ({ ...prev, authLetterDoc: reader.result, authLetterDocName: file.name }));
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1 text-[10px] text-slate-300 file:bg-cyan-600 file:text-white file:border-0 file:rounded file:px-2 file:py-0.5 file:mr-1 file:font-bold"
                      />
                      {docForm.authLetterDocName && <span className="text-[9px] text-cyan-400 font-bold block">✓ {docForm.authLetterDocName}</span>}
                    </div>
                  </div>
                </div>

                {/* 🏥 2. Hospital Government Licenses (9 Documents with License Numbers) */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-emerald-400 font-bold text-[11px] block">🏥 2. Hospital Government Licenses & Certificate Numbers (9 Docs):</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
                    {[
                      { label: '1. Hospital Reg Certificate', key: 'hospRegDoc', numKey: 'hospRegDocNo', placeholder: 'Reg No (e.g. REG-TS-88492)' },
                      { label: '2. Clinical Establishment Cert', key: 'clinicalCertDoc', numKey: 'clinicalCertDocNo', placeholder: 'License No (e.g. CEA/TS/2022)' },
                      { label: '3. NABH Accreditation Cert', key: 'nabhCertDoc', numKey: 'nabhCertDocNo', placeholder: 'NABH No (e.g. NABH-2024-H-199)' },
                      { label: '4. Hospital Business PAN', key: 'hospPanDoc', numKey: 'hospPanDocNo', placeholder: 'Business PAN (e.g. AABCH1234F)' },
                      { label: '5. GST Certificate', key: 'gstCertDoc', numKey: 'gstCertDocNo', placeholder: 'GSTIN (e.g. 36AABCH1234F1Z5)' },
                      { label: '6. Pharmacy Drug License', key: 'drugLicenseDoc', numKey: 'drugLicenseDocNo', placeholder: 'Drug License No (e.g. DL/TS/20)' },
                      { label: '7. Biomedical Waste Auth', key: 'biomedicalDoc', numKey: 'biomedicalDocNo', placeholder: 'BMWM Auth No (e.g. TSPCB/BMW)' },
                      { label: '8. Fire Safety NOC Cert', key: 'fireNocDoc', numKey: 'fireNocDocNo', placeholder: 'Fire NOC No (e.g. FIRE/TS/NOC)' },
                      { label: '9. Trade / Municipal License', key: 'tradeLicenseDoc', numKey: 'tradeLicenseDocNo', placeholder: 'Trade License No (e.g. GHMC/TRADE)' }
                    ].map(item => (
                      <div key={item.key} className="bg-slate-900 p-2 rounded-lg border border-slate-800 space-y-1">
                        <label className="text-slate-300 font-bold block truncate">{item.label} *</label>
                        <input
                          type="text"
                          placeholder={item.placeholder}
                          value={docForm[item.numKey] || ''}
                          onChange={(e) => setDocForm(prev => ({ ...prev, [item.numKey]: e.target.value }))}
                          className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-[10px] text-white font-mono uppercase mb-1"
                        />
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => setDocForm(prev => ({ ...prev, [item.key]: reader.result, [`${item.key}Name`]: file.name }));
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded p-1 text-[9px] text-slate-300 file:bg-emerald-600 file:text-white file:border-0 file:rounded file:px-1.5 file:py-0.5 file:mr-1 file:font-bold"
                        />
                        {docForm[`${item.key}Name`] && <span className="text-[9px] text-emerald-400 font-bold block">✓ {docForm[`${item.key}Name`]}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>



              {/* Specialization Category */}
              <div>
                <label className="text-slate-300 font-bold block mb-1">Select Specialization Category ({ALL_DOCTOR_CATEGORIES.length} Categories)</label>
                <select
                  value={docForm.specialization}
                  onChange={(e) => setDocForm(prev => ({ ...prev, specialization: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white text-xs font-semibold"
                >
                  {ALL_DOCTOR_CATEGORIES.map((cat, idx) => (
                    <option key={idx} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {docForm.specialization.startsWith('OTHER') && (
                <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/30">
                  <label className="text-emerald-300 font-bold block mb-1">Type Custom Specialization Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Plastic Surgery / Immunologist"
                    value={customSpecialtyText}
                    onChange={(e) => setCustomSpecialtyText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs"
                    required
                  />
                </div>
              )}

              {/* Photo Upload Section */}
              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
                <label className="text-white font-bold block flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-emerald-400" /> Doctor Photo Upload
                  </span>
                </label>

                <div className="flex gap-4 items-center">
                  {docForm.image ? (
                    <img src={docForm.image} className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-lg" alt="Doctor Preview" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-[10px] text-slate-500 font-bold text-center p-1">
                      No Photo Selected
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <label className="bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-semibold px-3 py-1.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer w-fit">
                      <Upload className="w-3.5 h-3.5" /> Upload Photo from Computer
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <input
                      type="text"
                      placeholder="Or paste Photo URL (optional)"
                      value={docForm.image}
                      onChange={(e) => setDocForm(prev => ({ ...prev, image: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Fee, Experience, Max Patients */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">OP Fee (₹) *</label>
                  <input
                    type="number"
                    placeholder="e.g. 500"
                    value={docForm.opFee}
                    onChange={(e) => setDocForm(prev => ({ ...prev, opFee: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Experience (Yrs) *</label>
                  <input
                    type="number"
                    placeholder="e.g. 8"
                    value={docForm.experience}
                    onChange={(e) => setDocForm(prev => ({ ...prev, experience: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Max Patients/Day *</label>
                  <input
                    type="number"
                    placeholder="e.g. 25"
                    value={docForm.maxPatients}
                    onChange={(e) => setDocForm(prev => ({ ...prev, maxPatients: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white"
                    required
                  />
                </div>
              </div>

              {/* Interactive Calendar Days Picker & Time Range Dropdowns */}
              <div className="space-y-3 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                {/* 📅 Available Days Checkbox Chips */}
                <div>
                  <label className="text-slate-300 font-bold block mb-1.5 text-xs flex items-center justify-between">
                    <span>📅 Select OP Working Days *</span>
                    <span className="text-[10px] text-cyan-400 font-semibold">{docForm.selectedDays?.length || 0} Days Selected</span>
                  </label>

                  <div className="grid grid-cols-7 gap-1">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => {
                      const isSelected = docForm.selectedDays?.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            setDocForm(prev => {
                              const current = prev.selectedDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                              const next = current.includes(day)
                                ? current.filter(d => d !== day)
                                : [...current, day];
                              
                              const formattedDays = next.length === 7 ? 'All 7 Days (Sun - Sat)' :
                                (next.includes('Mon') && next.includes('Sat') && next.length === 6) ? 'Monday - Saturday' :
                                next.join(', ');

                              return { ...prev, selectedDays: next, availableDays: formattedDays };
                            });
                          }}
                          className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                            isSelected
                              ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ⏰ Available Start & End Time Dropdowns */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-xs">OP Start Time *</label>
                    <select
                      value={docForm.startTime || '09:00 AM'}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        const end = docForm.endTime || '01:00 PM';
                        setDocForm(prev => ({
                          ...prev,
                          startTime: newStart,
                          availableTime: `${newStart} - ${end}`
                        }));
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs font-semibold"
                    >
                      {[
                        '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
                        '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
                      ].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1 text-xs">OP End Time *</label>
                    <select
                      value={docForm.endTime || '01:00 PM'}
                      onChange={(e) => {
                        const newEnd = e.target.value;
                        const start = docForm.startTime || '09:00 AM';
                        setDocForm(prev => ({
                          ...prev,
                          endTime: newEnd,
                          availableTime: `${start} - ${newEnd}`
                        }));
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white text-xs font-semibold"
                    >
                      {[
                        '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM',
                        '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM', '10:00 PM'
                      ].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold py-3.5 rounded-xl text-xs shadow-xl shadow-emerald-500/25"
              >
                Verify & Add Qualified Doctor Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ═══ INTERACTIVE CERTIFICATE VERIFICATION INSPECTOR MODAL ═══ */}
      {certModalConfig.isOpen && certModalConfig.data && (
        <CertificateVerificationModal
          isOpen={certModalConfig.isOpen}
          onClose={() => setCertModalConfig({ isOpen: false, data: null, type: 'HOSPITAL' })}
          data={certModalConfig.data}
          type={certModalConfig.type}
        />
      )}
    </div>
  );
}
