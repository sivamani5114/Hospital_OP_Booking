import React, { useEffect, useRef } from 'react';
import MedCareQR from '../../utils/qrcode';

// Offline QR for the booking ticket (no external service).
export default function TicketQR({ value, size = 168 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      MedCareQR.draw(ref.current, String(value).slice(0, 100), size);
    } catch {
      // Payload too long: leave canvas blank, booking ID text still shows.
    }
  }, [value, size]);
  return <canvas ref={ref} width={size} height={size} className="rounded-xl border border-slate-200 bg-white" aria-label="Booking QR code" />;
}
