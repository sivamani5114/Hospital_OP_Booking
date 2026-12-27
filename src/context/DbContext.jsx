import React, { createContext, useContext, useState, useEffect } from 'react';
import { initialUsers, initialHospitals, initialDoctors, initialBookings, LEGACY_SAMPLE_IDS } from '../data/database';
import { DEMO_MODE, validateBookingSlot } from '../utils/validation';
import {
  syncAppointmentToBackend,
  listBackendHospitals,
  listBackendDoctors,
  listMyBackendAppointments,
  mapBackendAppointmentToLocal,
} from '../services/backendAppointments';
import { isBackendConfigured } from '../lib/supabaseClient';

const DbContext = createContext();

const safeReadArray = (key, fallback = []) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

// One-time browser purge for doctors, patients/users, and OP bookings.
// Runs before state initialization so existing UI stays intact with 0 old records.
const CLEAR_FLAG = 'carepulse_cleared_dpu_v1';
const runOneTimeDataClear = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (localStorage.getItem(CLEAR_FLAG) === 'done') return;
    [
      'op_db_doctors',
      'op_db_users',
      'op_db_bookings',
      'op_db_reviews',
      'op_db_notifications',
      'op_db_prescriptions',
      'op_doctors',
      'op_bookings',
      'op_prescriptions',
      'op_auth_user',
    ].forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(CLEAR_FLAG, 'done');
  } catch {
    // Ignore storage errors
  }
};

export function DbProvider({ children }) {
  runOneTimeDataClear();

  // Purge legacy OTP dispatch logs that stored plaintext codes (once).
  useEffect(() => {
    try {
      localStorage.removeItem('op_wa_otp_logs');
      localStorage.removeItem('op_admin_otp_logs');
      localStorage.removeItem('carepulse_wa_otp_logs');
    } catch (e) {}
  }, []);
  const [users, setUsers] = useState(() => {
    const legacyIds = new Set(LEGACY_SAMPLE_IDS.users);
    return safeReadArray('op_db_users', []).filter(u => u && !legacyIds.has(u._id));
  });

  const [hospitals, setHospitals] = useState(() => {
    const legacyIds = new Set(LEGACY_SAMPLE_IDS.hospitals);
    return safeReadArray('op_db_hospitals', initialHospitals).filter(h => h && !legacyIds.has(h._id));
  });

  const [doctors, setDoctors] = useState(() => {
    const legacyIds = new Set(LEGACY_SAMPLE_IDS.doctors);
    return safeReadArray('op_db_doctors', initialDoctors).filter(d => d && !legacyIds.has(d._id));
  });

  const [bookings, setBookings] = useState(() => {
    const legacyIds = new Set(LEGACY_SAMPLE_IDS.bookings);
    return safeReadArray('op_db_bookings', []).filter(b => b && !legacyIds.has(b._id) && !legacyIds.has(b.id));
  });

  const [reviews, setReviews] = useState(() => safeReadArray('op_db_reviews', []));

  const [notifications, setNotifications] = useState(() => safeReadArray('op_db_notifications', []));

  const [prescriptions, setPrescriptions] = useState(() => safeReadArray('op_db_prescriptions', []));

  const [lastLiveSync, setLastLiveSync] = useState(Date.now());

  // Hydrate approved hospitals, active doctors, and user appointments from Supabase when configured.
  useEffect(() => {
    if (!isBackendConfigured) return;
    let cancelled = false;
    (async () => {
      const [hRes, dRes, aRes] = await Promise.all([
        listBackendHospitals(),
        listBackendDoctors(),
        listMyBackendAppointments(),
      ]);
      if (cancelled) return;
      if (hRes.success && hRes.hospitals.length > 0) {
        setHospitals((prev) => {
          const ids = new Set(hRes.hospitals.map((h) => h._id));
          return [...hRes.hospitals, ...prev.filter((p) => !ids.has(p._id))];
        });
      }
      if (dRes.success && dRes.doctors.length > 0) {
        setDoctors((prev) => {
          const ids = new Set(dRes.doctors.map((d) => d._id));
          return [...dRes.doctors, ...prev.filter((p) => !ids.has(p._id))];
        });
      }
      if (aRes.success && aRes.appointments.length > 0) {
        const mapped = aRes.appointments.map(mapBackendAppointmentToLocal);
        setBookings((prev) => {
          const ids = new Set(mapped.map((b) => b.bookingId));
          return [...mapped, ...prev.filter((p) => !ids.has(p.bookingId))];
        });
      }
    })().catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // ═══ REAL-TIME CROSS-TAB & MULTI-DEVICE BROADCAST CHANNEL ENGINE ═══
  useEffect(() => {
    let liveChannel = null;
    try {
      if (typeof window !== 'undefined' && window.BroadcastChannel) {
        liveChannel = new BroadcastChannel('carepulse_live_db_sync');
        liveChannel.onmessage = (event) => {
          if (event.data && event.data.type === 'DB_STATE_UPDATE') {
            const { entity } = event.data;
            if (entity === 'ALL' || entity === 'bookings') {
              const b = localStorage.getItem('op_db_bookings');
              if (b) setBookings(JSON.parse(b));
            }
            if (entity === 'ALL' || entity === 'hospitals') {
              const h = localStorage.getItem('op_db_hospitals');
              if (h) setHospitals(JSON.parse(h));
            }
            if (entity === 'ALL' || entity === 'doctors') {
              const d = localStorage.getItem('op_db_doctors');
              if (d) setDoctors(JSON.parse(d));
            }
            if (entity === 'ALL' || entity === 'users') {
              const u = localStorage.getItem('op_db_users');
              if (u) setUsers(JSON.parse(u));
            }
            if (entity === 'ALL' || entity === 'notifications') {
              const n = localStorage.getItem('op_db_notifications');
              if (n) setNotifications(JSON.parse(n));
            }
            if (entity === 'ALL' || entity === 'prescriptions') {
              const p = localStorage.getItem('op_db_prescriptions');
              if (p) setPrescriptions(JSON.parse(p));
            }
            if (entity === 'ALL' || entity === 'reviews') {
              const r = localStorage.getItem('op_db_reviews');
              if (r) setReviews(JSON.parse(r));
            }
            setLastLiveSync(Date.now());
          }
        };
      }
    } catch (e) {
      // BroadcastChannel not supported in this browser, fallback to storage events only
    }

    // Storage Event Listener (Cross-window multi-browser real-time sync)
    const handleStorageChange = (e) => {
      try {
        if (e.key === 'op_db_bookings' && e.newValue) setBookings(JSON.parse(e.newValue));
        if (e.key === 'op_db_hospitals' && e.newValue) setHospitals(JSON.parse(e.newValue));
        if (e.key === 'op_db_doctors' && e.newValue) setDoctors(JSON.parse(e.newValue));
        if (e.key === 'op_db_users' && e.newValue) setUsers(JSON.parse(e.newValue));
        if (e.key === 'op_db_notifications' && e.newValue) setNotifications(JSON.parse(e.newValue));
        if (e.key === 'op_db_prescriptions' && e.newValue) setPrescriptions(JSON.parse(e.newValue));
        if (e.key === 'op_db_reviews' && e.newValue) setReviews(JSON.parse(e.newValue));
        setLastLiveSync(Date.now());
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);

    // Periodic Heartbeat Reconciler (Ensures live accuracy every 2.5s)
    const syncInterval = setInterval(() => {
      try {
        const b = localStorage.getItem('op_db_bookings');
        if (b) {
          const parsed = JSON.parse(b);
          setBookings(prev => JSON.stringify(prev) !== b ? parsed : prev);
        }
        const h = localStorage.getItem('op_db_hospitals');
        if (h) {
          const parsed = JSON.parse(h);
          setHospitals(prev => JSON.stringify(prev) !== h ? parsed : prev);
        }
        const d = localStorage.getItem('op_db_doctors');
        if (d) {
          const parsed = JSON.parse(d);
          setDoctors(prev => JSON.stringify(prev) !== d ? parsed : prev);
        }
      } catch (err) {}
    }, 2500);

    return () => {
      if (liveChannel) liveChannel.close();
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(syncInterval);
    };
  }, []);

  const broadcastLiveChange = (entity) => {
    try {
      if (typeof window !== 'undefined' && window.BroadcastChannel) {
        const ch = new BroadcastChannel('carepulse_live_db_sync');
        ch.postMessage({ type: 'DB_STATE_UPDATE', entity, timestamp: Date.now() });
        ch.close();
      }
    } catch (e) {}
  };

  // Sync to LocalStorage & Trigger Live Broadcast
  useEffect(() => {
    localStorage.setItem('op_db_users', JSON.stringify(users));
    broadcastLiveChange('users');
  }, [users]);

  useEffect(() => {
    localStorage.setItem('op_db_hospitals', JSON.stringify(hospitals));
    broadcastLiveChange('hospitals');
  }, [hospitals]);

  useEffect(() => {
    localStorage.setItem('op_db_doctors', JSON.stringify(doctors));
    broadcastLiveChange('doctors');
  }, [doctors]);

  useEffect(() => {
    localStorage.setItem('op_db_bookings', JSON.stringify(bookings));
    broadcastLiveChange('bookings');
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem('op_db_reviews', JSON.stringify(reviews));
    broadcastLiveChange('reviews');
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('op_db_notifications', JSON.stringify(notifications));
    broadcastLiveChange('notifications');
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('op_db_prescriptions', JSON.stringify(prescriptions));
    broadcastLiveChange('prescriptions');
  }, [prescriptions]);

  // --- USER CRUD ---
  const addUser = (userData) => {
    const newUser = {
      _id: `usr-${Date.now()}`,
      patientId: userData.patientId || ('CP-PAT-' + Math.floor(100000 + Math.random() * 900000)),
      ...userData,
      status: 'ACTIVE',
      createdAt: new Date().toISOString().split('T')[0]
    };
    setUsers(prev => [newUser, ...prev]);
    return newUser;
  };

  const updateUser = (id, fields) => {
    setUsers(prev => prev.map(u => u._id === id ? { ...u, ...fields } : u));
  };

  const deleteUser = (id) => {
    setUsers(prev => prev.filter(u => u._id !== id));
  };

  const toggleUserStatus = (id) => {
    setUsers(prev => prev.map(u => u._id === id ? { ...u, status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : u));
  };

  const resetUserPassword = (id, newPassword) => {
    setUsers(prev => prev.map(u => u._id === id ? { ...u, password: newPassword } : u));
  };

  // --- HOSPITAL CRUD ---
  const addHospital = (hospData) => {
    const newHosp = {
      _id: `hosp-${Date.now()}`,
      status: 'APPROVED',
      createdAt: new Date().toISOString().split('T')[0],
      logo: hospData.logo || 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=600&auto=format&fit=crop&q=80',
      ...hospData
    };
    setHospitals(prev => [newHosp, ...prev]);
    return newHosp;
  };

  const registerHospitalSelf = (hospData, password) => {
    const newHosp = {
      _id: `hosp-${Date.now()}`,
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      logo: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=600&auto=format&fit=crop&q=80',
      ...hospData
    };
    setHospitals(prev => [newHosp, ...prev]);

    addUser({
      fullName: `${hospData.hospitalName} Desk`,
      phone: hospData.phone,
      email: hospData.email,
      password: password,
      role: 'HOSPITAL',
      hospitalId: newHosp._id
    });

    return newHosp;
  };

  const updateHospital = (id, fields) => {
    setHospitals(prev => prev.map(h => h._id === id ? { ...h, ...fields } : h));
  };

  const deleteHospital = (id) => {
    setHospitals(prev => prev.filter(h => h._id !== id));
  };

  const approveHospital = (id) => {
    setHospitals(prev => prev.map(h => h._id === id ? { ...h, status: 'APPROVED', rejectionReason: '' } : h));
  };

  const rejectHospital = (id, reason) => {
    setHospitals(prev => prev.map(h => h._id === id ? { ...h, status: 'REJECTED', rejectionReason: reason || 'Documents verification failed.' } : h));
  };

  const toggleHospitalStatus = (id) => {
    setHospitals(prev => prev.map(h => h._id === id ? { ...h, status: h.status === 'ACTIVE' || h.status === 'APPROVED' ? 'SUSPENDED' : 'APPROVED' } : h));
  };

  // --- DOCTOR CRUD ---
  const addDoctor = (docData) => {
    const newDoc = {
      _id: `doc-${Date.now()}`,
      status: 'ACTIVE',
      image: docData.image || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&auto=format&fit=crop&q=80',
      ...docData
    };
    setDoctors(prev => [newDoc, ...prev]);
    return newDoc;
  };

  const updateDoctor = (id, fields) => {
    setDoctors(prev => prev.map(d => d._id === id ? { ...d, ...fields } : d));
  };

  const deleteDoctor = (id) => {
    setDoctors(prev => prev.filter(d => d._id !== id));
  };

  const toggleDoctorStatus = (id) => {
    setDoctors(prev => prev.map(d => d._id === id ? { ...d, status: d.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : d));
  };

  // --- BOOKING CRUD ---
  const createBooking = (bookingData) => {
    const doctor = doctors.find(d => String(d._id) === String(bookingData.doctorId));
    if (doctor && bookingData.date) {
      const check = validateBookingSlot({ doctor, date: bookingData.date, time: bookingData.time, bookings });
      if (!check.valid) return { error: check.error };
    }
    const sameDayCount = bookings.filter(b => String(b.doctorId) === String(bookingData.doctorId) && String(b.date).slice(0,10) === String(bookingData.date).slice(0,10) && !/cancel/i.test(String(b.status || ''))).length;
    const newBooking = {
      tokenNumber: `T-${sameDayCount + 1}`,
      _id: `bk-${Date.now()}`,
      bookingId: `OP-BK-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Confirmed',
      createdAt: new Date().toISOString().split('T')[0],
      ...bookingData
    };
    setBookings(prev => [newBooking, ...prev]);
    // Phase 1: fire-and-forget backend sync (no-op without Supabase env /
    // backend patient session; never blocks the local booking).
    syncAppointmentToBackend(newBooking).catch(() => {});
    return newBooking;
  };

  const updateBookingStatus = (id, newStatus) => {
    setBookings(prev => prev.map(b => b._id === id ? { ...b, status: newStatus } : b));
  };

  const updateBooking = (id, fields) => {
    setBookings(prev => prev.map(b => b._id === id ? { ...b, ...fields } : b));
  };

  const deleteBooking = (id) => {
    setBookings(prev => prev.filter(b => b._id !== id));
  };

  // --- REVIEWS CRUD ---
  const addReview = (reviewData) => {
    const newReview = {
      _id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      ...reviewData
    };
    setReviews(prev => [newReview, ...prev]);
    // Also update doctor's average rating
    const doctorReviews = [...reviews, newReview].filter(r => r.doctorId === reviewData.doctorId);
    const avgRating = doctorReviews.reduce((s, r) => s + r.stars, 0) / doctorReviews.length;
    setDoctors(prev => prev.map(d => d._id === reviewData.doctorId ? { ...d, avgRating: Math.round(avgRating * 10) / 10, totalReviews: doctorReviews.length } : d));
    return newReview;
  };

  const getReviewsByDoctor = (doctorId) => reviews.filter(r => r.doctorId === doctorId);

  const hasUserReviewedBooking = (bookingId) => reviews.some(r => r.bookingId === bookingId);

  // --- NOTIFICATIONS ---
  const addNotification = (notif) => {
    const newNotif = {
      _id: `notif-${Date.now()}`,
      read: false,
      createdAt: new Date().toISOString(),
      ...notif
    };
    setNotifications(prev => [newNotif, ...prev]);
    return newNotif;
  };

  const markNotificationRead = (id) => {
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
  };

  const clearNotifications = () => setNotifications([]);

  // --- PRESCRIPTIONS ---
  const addPrescription = (prescData) => {
    const newPresc = {
      _id: `presc-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      ...prescData
    };
    setPrescriptions(prev => [newPresc, ...prev]);
    return newPresc;
  };

  const getPrescriptionsByUser = (userId, userPhone) => {
    return prescriptions.filter(p => p.userId === userId || p.userPhone === userPhone);
  };

  const getPrescriptionsByBooking = (bookingId) => {
    return prescriptions.filter(p => p.bookingId === bookingId);
  };

  return (
    <DbContext.Provider value={{
      users, addUser, updateUser, deleteUser, toggleUserStatus, resetUserPassword,
      hospitals, addHospital, registerHospitalSelf, updateHospital, deleteHospital, approveHospital, rejectHospital, toggleHospitalStatus,
      doctors, addDoctor, updateDoctor, deleteDoctor, toggleDoctorStatus,
      bookings, createBooking, updateBookingStatus, updateBooking, deleteBooking,
      reviews, addReview, getReviewsByDoctor, hasUserReviewedBooking,
      notifications, addNotification, markNotificationRead, clearNotifications,
      prescriptions, addPrescription, getPrescriptionsByUser, getPrescriptionsByBooking,
      lastLiveSync, broadcastLiveChange
    }}>
      {children}
    </DbContext.Provider>
  );
}

export function useDb() {
  return useContext(DbContext);
}
