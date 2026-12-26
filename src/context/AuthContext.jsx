import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDb } from './DbContext';
import { sanitizeInput, checkRateLimit, recordFailedAttempt, resetRateLimit, logSecurityEvent } from '../utils/securityEngine';
import { validateIndianMobile, validateEmail, validatePassword, normalizeIndianMobile } from '../utils/validation';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const { users, addUser } = useDb();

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

  // LOGIN VALIDATION
  const login = (phone, password) => {
    const cleanPhone = normalizeIndianMobile(phone);
    const cleanPass = (password || '').toString().trim();

    if (!validateIndianMobile(cleanPhone).valid) {
      showToast('❌ Please enter a valid 10-digit mobile number!', 'error');
      return { success: false, error: 'Invalid phone number.' };
    }

    // Find matching user
    let user = (users || []).find(u => {
      if (u.phone !== cleanPhone) return false;
      if (u.password === cleanPass) return true;
      return false;
    });

    if (!user) {
      showToast('❌ Invalid phone number or password.', 'error');
      alert('❌ Invalid phone number or password!\n\nPlease check your credentials and try again.');
      return { success: false, error: 'Invalid credentials.' };
    }

    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      logSecurityEvent('BLOCKED_LOGIN_ATTEMPT', `Deactivated user +91 ${cleanPhone} attempted sign in.`, 'WARNING');
      showToast('❌ Your account has been suspended by Administration.', 'error');
      return { success: false, error: 'Account deactivated.' };
    }

    // Reset rate limiter on successful authentication
    resetRateLimit(cleanPhone);
    const { password: _pw, ...safeUser } = user;
    setCurrentUser(safeUser);
    logSecurityEvent('AUTH_LOGIN_SUCCESS', `User [${user.fullName}] signed in as ${user.role}.`, 'INFO');
    showToast(`✅ Welcome back, ${user.fullName}!`, 'success');
    return { success: true, user: safeUser };
  };

  // REGISTER USER (With Input Sanitization)
  const registerUser = (patientData) => {
    const cleanFullName = sanitizeInput(patientData.fullName);
    const cleanPhone = sanitizeInput(patientData.phone).replace(/[^0-9]/g, '').slice(-10);
    const cleanEmail = sanitizeInput(patientData.email).toLowerCase();
    const cleanAddress = sanitizeInput(patientData.address);

    const phoneCheck = validateIndianMobile(cleanPhone);
    if (!phoneCheck.valid) { showToast(`❌ ${phoneCheck.error}`, 'error'); return { success: false, error: phoneCheck.error }; }
    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.valid) { showToast(`❌ ${emailCheck.error}`, 'error'); return { success: false, error: emailCheck.error }; }
    const pwCheck = validatePassword(patientData.password);
    if (!pwCheck.valid) { showToast(`❌ ${pwCheck.error}`, 'error'); return { success: false, error: pwCheck.error }; }

    // 1. Phone number unique check
    const existingPhone = users.find(u => u.phone === cleanPhone);
    if (existingPhone) {
      showToast('❌ Phone number already registered!', 'error');
      return { success: false, error: 'Phone number already registered.' };
    }

    // 2. Email unique check
    const existingEmail = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existingEmail) {
      showToast('❌ Email address already registered!', 'error');
      return { success: false, error: 'Email address already registered.' };
    }

    // 3. Password match check
    if (patientData.password !== patientData.confirmPassword) {
      showToast('❌ Passwords do not match!', 'error');
      return { success: false, error: 'Passwords do not match.' };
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
    showToast('✅ Registration successful. Please login.', 'success');
    return { success: true, user: newUser };
  };

  const logout = () => {
    setCurrentUser(null);
    showToast('Logged out successfully.', 'info');
  };

  return (
    <AuthContext.Provider value={{
      currentUser, setCurrentUser, login, registerUser, logout, toastMessage, showToast
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
