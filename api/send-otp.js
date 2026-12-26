/**
 * Vercel Serverless API Route: /api/send-otp
 * Dual-Route Fast2SMS Dispatcher (Route 1: "otp" -> Fallback Route 2: "q")
 *
 * Required environment variable (set in Vercel Project Settings):
 *   FAST2SMS_API_KEY
 * Never hardcode the key in source. Rotate any key that was previously
 * committed/shared. OTP values are never logged or returned.
 */

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  const apiKey = process.env.FAST2SMS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ success: false, message: 'SMS service is not configured.' });
  }

  const { phone, otp } = req.body || {};
  const cleanPhone = String(phone || '').replace(/[^0-9]/g, '').slice(-10);
  const cleanOtp = String(otp || '').replace(/[^0-9]/g, '');

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ success: false, message: 'Invalid 10-digit mobile number' });
  }
  if (!/^\d{4,6}$/.test(cleanOtp)) {
    return res.status(400).json({ success: false, message: 'Invalid OTP format' });
  }

  // Attempt 1: dedicated "otp" route
  try {
    const otpUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey)}&route=otp&variables_values=${cleanOtp}&numbers=${cleanPhone}&flash=0`;
    const resp1 = await fetch(otpUrl, { method: 'GET', headers: { 'Cache-Control': 'no-cache' } });
    const data1 = await resp1.json();
    if (data1.return === true) {
      return res.status(200).json({ success: true, route: 'otp', requestId: data1.request_id || 'OK', message: 'SMS sent.' });
    }
  } catch (err1) {
    console.warn('[Fast2SMS] OTP route error:', err1.message);
  }

  // Attempt 2: fallback "q" (quick SMS) route
  try {
    const smsText = `Your CarePulse Hospital OP OTP is ${cleanOtp}. Valid for 5 minutes. Do not share.`;
    const quickUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey)}&route=q&message=${encodeURIComponent(smsText)}&language=english&flash=0&numbers=${cleanPhone}`;
    const resp2 = await fetch(quickUrl, { method: 'GET', headers: { 'Cache-Control': 'no-cache' } });
    const data2 = await resp2.json();
    if (data2.return === true) {
      return res.status(200).json({ success: true, route: 'quick_sms', requestId: data2.request_id || 'OK', message: 'SMS sent.' });
    }
    return res.status(200).json({ success: false, message: 'SMS dispatch failed. Please try again.' });
  } catch (err2) {
    console.error('[Fast2SMS] Quick SMS route error:', err2.message);
    return res.status(500).json({ success: false, message: 'SMS dispatch failed. Please try again.' });
  }
}
