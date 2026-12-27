/**
 * CarePulse WhatsApp Dispatch Helper (OTP deferred for later phase)
 * No personal phone numbers or OTP codes are stored or logged here.
 */

export const ADMIN_PHONE_NUMBER = '9876543210';

export function sendWhatsAppOtpToUser(recipientPhone) {
  const cleanPhone = String(recipientPhone || '').replace(/[^0-9]/g, '').slice(-10);
  const dispatchRecord = {
    id: `wa-${Date.now()}`,
    recipient: cleanPhone,
    status: 'PENDING_SETUP',
    timestamp: new Date().toLocaleTimeString(),
  };

  try {
    const existingLogs = JSON.parse(localStorage.getItem('op_wa_otp_logs') || '[]');
    localStorage.setItem('op_wa_otp_logs', JSON.stringify([dispatchRecord, ...existingLogs].slice(0, 100)));
  } catch {
    // Ignore storage errors
  }

  return { success: false, recipient: cleanPhone, message: 'WhatsApp OTP integration is pending setup.' };
}

export function getWaOtpLogs() {
  try {
    return JSON.parse(localStorage.getItem('op_wa_otp_logs') || '[]').map(({ code, otp, otpCode, ...rest }) => rest);
  } catch {
    return [];
  }
}
