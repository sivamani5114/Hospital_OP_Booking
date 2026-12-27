import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDb } from '../../context/DbContext';
import { validateIndianMobile, validateEmail, validatePassword } from '../../utils/validation';
import { ALL_INDIAN_CITIES } from '../../utils/citiesData';
import {
  Building2, ArrowLeft, CheckCircle2, ShieldCheck,
  MapPin, Settings, Lock, Info
} from 'lucide-react';

export default function HospitalRegister({ onGoToLogin }) {
  const { showToast } = useAuth();
  const { registerHospitalSelf, users, hospitals } = useDb();

  const [hospitalForm, setHospitalForm] = useState({
    hospitalName: '',
    hospitalType: 'Private',
    establishedYear: '',
    logo: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=600&auto=format&fit=crop&q=80',
    logoFileName: '',
    email: '',
    phone: '',
    landline: '',
    city: '',
    area: '',
    address: '',
    mapsUrl: '',
    facilities: [],
    slotDurationMinutes: '15',
    opFee: '500',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});

  const clearFieldError = (field) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const handleHospitalSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!hospitalForm.hospitalName.trim() || hospitalForm.hospitalName.trim().length < 2) {
      nextErrors.hospitalName = 'Enter the hospital name.';
    }
    const phoneCheck = validateIndianMobile(hospitalForm.phone);
    if (!phoneCheck.valid) {
      nextErrors.phone = phoneCheck.error;
    } else if ((users || []).some(u => u.phone === phoneCheck.value) || (hospitals || []).some(h => h.phone === phoneCheck.value)) {
      nextErrors.phone = 'This phone number is already registered. Please login.';
    }
    const emailCheck = validateEmail(hospitalForm.email);
    if (!emailCheck.valid) {
      nextErrors.email = emailCheck.error;
    }
    if (!hospitalForm.city.trim()) {
      nextErrors.city = 'Enter or select a city.';
    }
    if (!hospitalForm.area.trim()) {
      nextErrors.area = 'Enter the area or locality.';
    }
    const feeNum = Number(hospitalForm.opFee);
    if (hospitalForm.opFee === '' || Number.isNaN(feeNum) || feeNum < 0) {
      nextErrors.opFee = 'Enter a valid non-negative OP fee.';
    }
    const pwCheck = validatePassword(hospitalForm.password);
    if (!pwCheck.valid) {
      nextErrors.password = pwCheck.error;
    }
    if (hospitalForm.password !== hospitalForm.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    registerHospitalSelf({
      hospitalName: hospitalForm.hospitalName.trim(),
      hospitalType: hospitalForm.hospitalType,
      establishedYear: hospitalForm.establishedYear,
      logo: hospitalForm.logo,
      phone: phoneCheck.value,
      email: emailCheck.value,
      landline: hospitalForm.landline.trim(),
      city: hospitalForm.city.trim(),
      area: hospitalForm.area.trim(),
      address: hospitalForm.address.trim() || `${hospitalForm.area.trim()}, ${hospitalForm.city.trim()}`,
      mapsUrl: hospitalForm.mapsUrl.trim(),
      facilities: hospitalForm.facilities,
      slotDurationMinutes: Number(hospitalForm.slotDurationMinutes) || 15,
      hospitalTimings: '09:00 AM - 08:00 PM',
      opFee: feeNum,
      emergencyAvailable: hospitalForm.facilities.includes('Emergency 24/7'),
      departments: ['General Medicine', 'Pediatrics', 'Cardiology']
    }, hospitalForm.password);

    showToast('Hospital submitted! Status is Pending Verification until admin reviews.', 'success');
    if (onGoToLogin) {
      setTimeout(() => onGoToLogin(), 1500);
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row items-stretch w-full bg-white">

      {/* Left Branding Panel */}
      <div className="on-dark hidden lg:flex flex-col justify-between w-[380px] xl:w-[420px] flex-shrink-0 bg-gradient-to-br from-emerald-700 via-teal-800 to-emerald-950 p-8 lg:p-12 relative overflow-hidden text-white">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-emerald-400/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-teal-400/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center backdrop-blur-sm">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-white font-extrabold text-xl font-outfit tracking-tight block leading-none">CarePulse OP</span>
              <span className="text-[10px] text-emerald-200 font-bold uppercase tracking-widest mt-1 block">Hospital Desk</span>
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-white leading-tight mb-3 font-outfit">
            Register Your<br />
            <span className="text-emerald-200">Hospital / Clinic</span>
          </h2>
          <p className="text-emerald-100/90 text-xs leading-relaxed">
            Quick single-step hospital onboarding. Manage doctor schedules, real-time OP queues, and add bank & UPI details securely inside your Hospital Profile.
          </p>
        </div>

        <div className="space-y-3 my-8 relative z-10">
          {[
            { title: 'Manage Doctors & Slots', desc: 'Add doctors with custom timings & fees' },
            { title: 'Real-Time OP Queue', desc: 'Live token counter and queue management' },
            { title: 'Bank Details in Profile', desc: 'Add settlement bank & UPI ID anytime after signup' },
            { title: 'Revenue & Reports', desc: 'Instant daily OP collection summaries' },
          ].map((f, i) => (
            <div key={i} className="bg-white/10 p-3.5 rounded-2xl border border-white/15 backdrop-blur-sm">
              <p className="text-white font-semibold text-xs">{f.title}</p>
              <p className="text-emerald-100/80 text-[11px]">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-emerald-100/85 flex items-center gap-1.5 pt-4 border-t border-white/15 relative z-10">
          <ShieldCheck className="w-4 h-4 text-emerald-200 shrink-0" />
          <span>Single-Step Hospital Registration</span>
        </div>
      </div>

      {/* Right Single-Step Form Panel */}
      <div className="flex-1 flex flex-col w-full bg-slate-50/50">
        <div className="flex items-center justify-between px-4 sm:px-8 py-3.5 border-b border-slate-200 bg-white w-full">
          <button
            type="button"
            onClick={onGoToLogin}
            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Hospital Desk Login
          </button>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Single Step
          </span>
        </div>

        <div className="flex-1 p-4 sm:p-8 lg:p-12 w-full">
          <div className="w-full max-w-4xl mx-auto space-y-6">

            <div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-3 text-emerald-700">
                <Building2 className="w-5 h-5" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-outfit text-slate-900">Hospital Registration</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Complete all details in one simple form. Bank & UPI details can be added later in Hospital Profile.
              </p>
            </div>

            <form onSubmit={handleHospitalSubmit} noValidate className="space-y-5 text-xs w-full">

              {/* 1. Basic & Contact Details */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Building2 className="w-4 h-4 text-emerald-600" /> Basic & Contact Details
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Hospital Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. City Care Hospital"
                      value={hospitalForm.hospitalName}
                      onChange={(e) => {
                        clearFieldError('hospitalName');
                        setHospitalForm(prev => ({ ...prev, hospitalName: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.hospitalName ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.hospitalName && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.hospitalName}</p>}
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Hospital Type *</label>
                    <select
                      value={hospitalForm.hospitalType}
                      onChange={(e) => setHospitalForm(prev => ({ ...prev, hospitalType: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
                    >
                      <option value="Private">Private Hospital</option>
                      <option value="Government">Government Hospital</option>
                      <option value="Corporate">Corporate Multi-Speciality</option>
                      <option value="Clinic">Polyclinic / Specialty Clinic</option>
                    </select>
                  </div>
                </div>

                {/* Photo Upload */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <label className="text-slate-700 font-semibold block text-xs">Hospital Building Photo / Logo (Optional)</label>
                  <div className="flex items-center gap-3 w-full">
                    {hospitalForm.logo && (
                      <img src={hospitalForm.logo} className="w-12 h-12 rounded-xl object-cover border border-emerald-200 shadow-xs shrink-0" alt="Hospital Preview" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setHospitalForm(prev => ({ ...prev, logo: reader.result, logoFileName: file.name }));
                            showToast(`Hospital Photo Uploaded: ${file.name}`, 'success');
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="flex-1 w-full bg-white border border-slate-300 rounded-xl p-2 text-xs text-slate-700 file:bg-emerald-600 file:text-white file:border-0 file:rounded-lg file:px-3 file:py-1 file:mr-2 file:font-semibold cursor-pointer"
                    />
                  </div>
                  {hospitalForm.logoFileName && (
                    <span className="text-[11px] text-emerald-700 font-semibold block">
                      ✓ Selected: {hospitalForm.logoFileName}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-slate-700 font-semibold block">Hospital Phone Number *</label>
                      {hospitalForm.phone.length === 10 && /^[6-9]\d{9}$/.test(hospitalForm.phone) ? (
                        <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Valid
                        </span>
                      ) : hospitalForm.phone.length > 0 && !/^[6-9]/.test(hospitalForm.phone) ? (
                        <span className="text-[10px] text-rose-700 font-bold">Must start with 6–9</span>
                      ) : null}
                    </div>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 text-slate-600 font-mono text-xs border-r border-slate-200 pr-2.5 pointer-events-none">
                        +91
                      </div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="9876543210"
                        value={hospitalForm.phone}
                        onChange={(e) => {
                          clearFieldError('phone');
                          setHospitalForm(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }));
                        }}
                        className={`w-full bg-white border rounded-xl pl-16 pr-3 py-3 text-sm text-slate-900 font-mono outline-none focus:border-emerald-600 ${errors.phone ? 'border-rose-500' : 'border-slate-300'}`}
                      />
                    </div>
                    {errors.phone && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Official Hospital Email *</label>
                    <input
                      type="email"
                      placeholder="e.g. contact@hospital.com"
                      value={hospitalForm.email}
                      onChange={(e) => {
                        clearFieldError('email');
                        setHospitalForm(prev => ({ ...prev, email: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.email ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.email && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Established Year (Optional)</label>
                    <input
                      type="number"
                      placeholder="e.g. 2015"
                      value={hospitalForm.establishedYear}
                      onChange={(e) => setHospitalForm(prev => ({ ...prev, establishedYear: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Landline Number (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. 040-23456789"
                      value={hospitalForm.landline}
                      onChange={(e) => setHospitalForm(prev => ({ ...prev, landline: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Location & Address */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <MapPin className="w-4 h-4 text-emerald-600" /> Location & Address
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">City *</label>
                    <input
                      type="text"
                      list="ap-india-cities"
                      placeholder="e.g. Vijayawada / Guntur / Tirupati"
                      value={hospitalForm.city}
                      onChange={(e) => {
                        clearFieldError('city');
                        setHospitalForm(prev => ({ ...prev, city: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.city ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    <datalist id="ap-india-cities">
                      {ALL_INDIAN_CITIES.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                    {errors.city && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Area / Locality *</label>
                    <input
                      type="text"
                      placeholder="e.g. Jubilee Hills / MG Road"
                      value={hospitalForm.area}
                      onChange={(e) => {
                        clearFieldError('area');
                        setHospitalForm(prev => ({ ...prev, area: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.area ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.area && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.area}</p>}
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Full Street Address (Optional)</label>
                  <input
                    type="text"
                    placeholder="Building, street, landmark..."
                    value={hospitalForm.address}
                    onChange={(e) => setHospitalForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Google Maps Location Link (Optional)</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        const searchQuery = hospitalForm.hospitalName || hospitalForm.city || 'Hospital near me';
                        const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}`;
                        window.open(mapsUrl, '_blank');
                        setHospitalForm(prev => ({ ...prev, mapsUrl: prev.mapsUrl || mapsUrl }));
                      }}
                      className="flex-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-semibold py-2 px-3 rounded-xl cursor-pointer"
                    >
                      Open Google Maps to Pick Pin
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if ('geolocation' in navigator) {
                          navigator.geolocation.getCurrentPosition((position) => {
                            const lat = position.coords.latitude;
                            const lng = position.coords.longitude;
                            const gpsLink = `https://www.google.com/maps?q=${lat},${lng}`;
                            setHospitalForm(prev => ({ ...prev, mapsUrl: gpsLink }));
                            showToast(`Device GPS Captured! (${lat.toFixed(4)}, ${lng.toFixed(4)})`, 'success');
                          });
                        }
                      }}
                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer"
                    >
                      Auto GPS Pin
                    </button>
                  </div>

                  <input
                    type="url"
                    placeholder="https://www.google.com/maps?q=latitude,longitude"
                    value={hospitalForm.mapsUrl}
                    onChange={(e) => setHospitalForm(prev => ({ ...prev, mapsUrl: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl p-3 text-slate-900 text-xs font-mono outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* 3. Facilities & OP Settings */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Settings className="w-4 h-4 text-emerald-600" /> Facilities & OP Settings
                </h3>

                <div>
                  <label className="text-slate-700 font-semibold block mb-2">Hospital Facilities Available</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px]">
                    {[
                      'Emergency 24/7', 'Pharmacy', 'Laboratory', 'Radiology / X-Ray',
                      'CT Scan', 'MRI', 'ICU', 'Ambulance 24/7', 'Blood Bank', 'Operation Theatre'
                    ].map((facility) => {
                      const isChecked = hospitalForm.facilities.includes(facility);
                      return (
                        <label key={facility} className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setHospitalForm(prev => ({ ...prev, facilities: [...prev.facilities, facility] }));
                              } else {
                                setHospitalForm(prev => ({ ...prev, facilities: prev.facilities.filter(f => f !== facility) }));
                              }
                            }}
                            className="rounded accent-emerald-600"
                          />
                          <span>{facility}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Base OP Fee (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="500"
                      value={hospitalForm.opFee}
                      onChange={(e) => {
                        clearFieldError('opFee');
                        setHospitalForm(prev => ({ ...prev, opFee: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.opFee ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.opFee && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.opFee}</p>}
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">OP Slot Duration</label>
                    <select
                      value={hospitalForm.slotDurationMinutes}
                      onChange={(e) => setHospitalForm(prev => ({ ...prev, slotDurationMinutes: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
                    >
                      <option value="10">10 Minutes</option>
                      <option value="15">15 Minutes</option>
                      <option value="20">20 Minutes</option>
                      <option value="30">30 Minutes</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 4. Account Password */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Lock className="w-4 h-4 text-emerald-600" /> Hospital Desk Password
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Password *</label>
                    <input
                      type="password"
                      placeholder="Min 8 chars, letter + number"
                      value={hospitalForm.password}
                      onChange={(e) => {
                        clearFieldError('password');
                        setHospitalForm(prev => ({ ...prev, password: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.password ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.password ? (
                      <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.password}</p>
                    ) : (
                      <p className="text-[11px] text-slate-500 mt-1">Minimum 8 characters with at least one letter and one number.</p>
                    )}
                  </div>

                  <div>
                    <label className="text-slate-700 font-semibold block mb-1.5">Confirm Password *</label>
                    <input
                      type="password"
                      placeholder="Re-enter password"
                      value={hospitalForm.confirmPassword}
                      onChange={(e) => {
                        clearFieldError('confirmPassword');
                        setHospitalForm(prev => ({ ...prev, confirmPassword: e.target.value }));
                      }}
                      className={`w-full bg-white border rounded-xl p-3 text-sm text-slate-900 outline-none focus:border-emerald-600 ${errors.confirmPassword ? 'border-rose-500' : 'border-slate-300'}`}
                    />
                    {errors.confirmPassword && <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.confirmPassword}</p>}
                  </div>
                </div>
              </div>

              {/* Note: Bank Details Collected Later via Secure Gateway Onboarding */}
              <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-4 flex items-start gap-2.5 text-xs text-cyan-900">
                <Info className="w-4 h-4 text-cyan-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Settlement Bank Details:</strong> We do not collect bank account or IFSC numbers in this frontend form. Settlement details will be onboarded securely once live backend payments (Razorpay) are enabled.
                </span>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3.5 rounded-xl text-sm shadow-lg shadow-emerald-600/20 cursor-pointer transition-all active:scale-[0.99]"
              >
                Submit Hospital Registration
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onGoToLogin}
                className="text-xs text-slate-600 hover:text-emerald-700 font-semibold transition-colors cursor-pointer"
              >
                Already have a hospital account? <span className="font-bold underline text-emerald-700">Login to Hospital Desk</span>
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
