import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDb } from './DbContext';
import { sanitizeInput, checkRateLimit, recordFailedAttempt, resetRateLimit, logSecurityEvent } from '../utils/securityEngine';
import { validateIndianMobile, validateEmail, validatePassword, normalizeIndianMobile } from '../utils/validation';
import { isBackendConfigured, signUpPatient, signInPatient, signOutBackend, getBackendSessionUser, onBackendAuthChange } from '../services/backendAuth';

const AuthContext = createContext();

// Disposable testing-only accounts (NEVER use personal/real passwords here).
// Shown ONLY when no real Supabase backend is configured.
export const TEST_ACCOUNTS = {
  USER: {
    _id: 'test-user-1',
    patientId: 'CP-USR-0001',
    fullName: 'Demo User',
    phone: '9876543210',
    email: 'demo.user@carepulse.local',
    dateOfBirth: '1998-05-15',
    gender: 'Male',
    address: 'Hyderabad',
    password: 'DemoUser@123',
    role: 'USER',
  },
  HOSPITAL: {
    _id: 'test-hosp-1',
    fullName: 'Demo Hospital Desk',
    phone: '9123456789',
    email: 'demo.hospital@carepulse.local',
    dateOfBirth: '1990-01-01',
    gender: 'Male',
    address: 'Hyderabad',
    password: 'DemoHosp@123',
    role: 'HOSPITAL',
    hospitalId: 'test-hosp-profile',
  },
  ADMIN: {
    _id: 'test-admin-1',
    fullName: 'Test Administrator',
    phone: '9000000001',
    email: 'demo.admin@carepulse.local',
    dateOfBirth: '1988-01-01',
    gender: 'Male',
    address: 'CarePulse Testing HQ',
    password: 'DemoAdmin@123',
    role: 'ADMIN',
  },
};

export function AuthProvider({ children }) {
  const { users, addUser, updateUser, hospitals, addHospital } = useDb();

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('op_auth_user');
    if (!saved) return null;
    try { const { password: _pw, ...safe } = JSON.parse(saved); return safe; } catch { return null; }
  });

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('op_auth_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('op_auth_user');
    }
  }, [currentUser]);

  // Phase 1: restore Supabase patient session when backend is configured.
  // When it is not configured this does nothing and local flow is unchanged.
  useEffect(() => {
    if (!isBackendConfigured) return undefined;
    let cancelled = false;
    getBackendSessionUser().then((backendUser) => {
      if (!cancelled && backendUser) setCurrentUser(backendUser);
    }).catch(() => {});
    const unsubscribe = onBackendAuthChange((backendUser) => {
      if (backendUser) setCurrentUser(backendUser);
      else setCurrentUser((prev) => (prev?.backend ? null : prev));
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);

  // LOGIN VALIDATION
  // options.portal === 'patient' + backend configured => Supabase email login.
  // Hospital/Admin portals keep the existing local login (Phase 1b).
  const login = async (phone, password, options = {}) => {
    if (isBackendConfigured && options.portal === 'patient' && options.mode !== 'local') {
      const rateKey = String(phone || '').trim().toLowerCase();
      const rate = checkRateLimit(rateKey);
      if (!rate.allowed) {
        showToast(rate.message, 'error');
        return { success: false, error: rate.message };
      }
      const result = await signInPatient(phone, password);
      if (!result.success) {
        const rec = recordFailedAttempt(rateKey);
        const msg = rec.lockUntil
          ? 'Too many failed attempts. Account temporarily locked for 15 minutes.'
          : (result.error || 'Login failed.');
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
      resetRateLimit(rateKey);
      setCurrentUser(result.user);
      showToast(`Welcome back, ${result.user.fullName || ''}!`, 'success');
      return { success: true, user: result.user };
    }
    const cleanPhone = normalizeIndianMobile(phone);
    const cleanPass = (password || '').toString().trim();

    if (!validateIndianMobile(cleanPhone).valid) {
      showToast('Please enter a valid 10-digit mobile number!', 'error');
      return { success: false, error: 'Invalid phone number.' };
    }

    // Enforce anti-brute-force rate limit before password comparison
    const rate = checkRateLimit(cleanPhone);
    if (!rate.allowed) {
      showToast(rate.message, 'error');
      return { success: false, error: rate.message };
    }

    // Find matching user
    let user = (users || []).find(u => {
      if (u.phone !== cleanPhone) return false;
      if (u.password && u.password === cleanPass) return true;
      return false;
    });

    if (!user) {
      const rec = recordFailedAttempt(cleanPhone);
      const msg = rec.lockUntil
        ? 'Too many failed attempts. Account temporarily locked for 15 minutes.'
        : 'Invalid phone number or password.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      logSecurityEvent('BLOCKED_LOGIN_ATTEMPT', `Deactivated user +91 ${cleanPhone} attempted sign in.`, 'WARNING');
      showToast('Your account has been suspended by Administration.', 'error');
      return { success: false, error: 'Account deactivated.' };
    }

    // Reset rate limiter on successful authentication
    resetRateLimit(cleanPhone);
    const { password: _pw, ...safeUser } = user;
    setCurrentUser(safeUser);
    logSecurityEvent('AUTH_LOGIN_SUCCESS', `User [${user.fullName}] signed in as ${user.role}.`, 'INFO');
    showToast(`Welcome back, ${user.fullName}!`, 'success');
    return { success: true, user: safeUser };
  };

  // REGISTER USER (With Input Sanitization)
  const registerUser = async (patientData) => {
    const cleanFullName = sanitizeInput(patientData.fullName);
    const cleanPhone = sanitizeInput(patientData.phone).replace(/[^0-9]/g, '').slice(-10);
    const cleanEmail = String(patientData.email || '').trim().toLowerCase();
    const cleanAddress = sanitizeInput(patientData.address);

    const phoneCheck = validateIndianMobile(cleanPhone);
    if (!phoneCheck.valid) { showToast(`${phoneCheck.error}`, 'error'); return { success: false, error: phoneCheck.error }; }
    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.valid) { showToast(`${emailCheck.error}`, 'error'); return { success: false, error: emailCheck.error }; }
    const pwCheck = validatePassword(patientData.password);
    if (!pwCheck.valid) { showToast(`${pwCheck.error}`, 'error'); return { success: false, error: pwCheck.error }; }

    // 1. Phone number unique check
    const existingPhone = isBackendConfigured ? null : users.find(u => u.phone === cleanPhone);
    if (existingPhone) {
      showToast('Phone number already registered!', 'error');
      return { success: false, error: 'Phone number already registered.' };
    }

    // 2. Email unique check
    const existingEmail = isBackendConfigured ? null : users.find(u => (u.email || '').toLowerCase() === cleanEmail);
    if (existingEmail) {
      showToast('Email address already registered!', 'error');
      return { success: false, error: 'Email address already registered.' };
    }

    // 3. Password match check
    if (patientData.password !== patientData.confirmPassword) {
      showToast('Passwords do not match!', 'error');
      return { success: false, error: 'Passwords do not match.' };
    }

    if (isBackendConfigured) {
      const result = await signUpPatient({
        fullName: cleanFullName, phone: cleanPhone, email: cleanEmail,
        dateOfBirth: patientData.dateOfBirth, gender: patientData.gender,
        address: cleanAddress, password: patientData.password,
      });
      if (!result.success) {
        const rawErr = result.error || 'Registration failed.';
        const friendlyErr = /rate limit/i.test(rawErr)
          ? 'Email limit reached (Supabase free tier allows only a few signup emails/hour). Please wait and try again, or turn off Confirm Email / add Custom SMTP in Supabase Auth settings.'
          : rawErr;
        showToast(friendlyErr, 'error');
        return { success: false, error: friendlyErr };
      }
      logSecurityEvent('PATIENT_REGISTERED', `New backend patient account created (${cleanFullName}).`, 'INFO');
      showToast(result.needsEmailConfirmation
        ? 'Registration successful. Please confirm your email, then login.'
        : 'Registration successful. Please login.', 'success');
      return { success: true, user: result.user, needsEmailConfirmation: result.needsEmailConfirmation };
    }

    const newUser = addUser({
      fullName: cleanFullName,
      phone: cleanPhone,
      email: cleanEmail,
      dateOfBirth: patientData.dateOfBirth,
      gender: patientData.gender,
      address: cleanAddress,
      password: patientData.password,
      role: 'USER'
    });

    logSecurityEvent('PATIENT_REGISTERED', `New patient account created for +91 ${cleanPhone} (${cleanFullName}).`, 'INFO');
    showToast('Registration successful. Please login.', 'success');
    return { success: true, user: newUser };
  };

  const logout = async () => {
    if (isBackendConfigured && currentUser?.backend) {
      try { await signOutBackend(); } catch (e) {}
    }
    setCurrentUser(null);
    showToast('Logged out successfully.', 'info');
  };

  const ensureTestAccount = (role, autoLogin = false) => {
    const preset = TEST_ACCOUNTS[role];
    if (!preset) return null;

    if (role === 'HOSPITAL' && preset.hospitalId && !(hospitals || []).some(h => h._id === preset.hospitalId)) {
      addHospital({
        _id: preset.hospitalId,
        hospitalName: 'Demo Testing Hospital',
        phone: preset.phone,
        email: preset.email,
        address: 'Testing Campus',
        area: 'Demo Area',
        city: 'Hyderabad',
        hospitalTimings: '09:00 AM - 06:00 PM',
        emergencyAvailable: false,
        departments: ['General Medicine'],
        opFee: 500,
        status: 'APPROVED',
      });
    }

    let account = (users || []).find(u => u.phone === preset.phone);
    if (!account) {
      account = addUser({ ...preset });
    } else if (!account.password || account.status !== 'ACTIVE' || (preset.hospitalId && account.hospitalId !== preset.hospitalId)) {
      const patch = {
        password: preset.password,
        status: 'ACTIVE',
        role: preset.role,
        ...(preset.hospitalId ? { hospitalId: preset.hospitalId } : {}),
      };
      updateUser(account._id, patch);
      account = { ...account, ...patch };
    }

    if (autoLogin) {
      resetRateLimit(preset.phone);
      const { password: _pw, ...safeUser } = account;
      setCurrentUser(safeUser);
      logSecurityEvent('AUTH_LOGIN_SUCCESS', `Testing account [${safeUser.fullName}] signed in as ${safeUser.role}.`, 'INFO');
      showToast(`Signed in as ${safeUser.fullName} (Testing)`, 'success');
    }

    return { phone: preset.phone, password: preset.password };
  };

  return (
    <AuthContext.Provider value={{
      currentUser, setCurrentUser, login, registerUser, logout, ensureTestAccount, toastMessage, showToast, isBackendConfigured
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
