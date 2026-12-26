// Shared validation + slot rules for CarePulse OP.
// Pure functions (no React/localStorage) so they can be unit-tested with node.

export const DEMO_MODE =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  import.meta.env.VITE_DEMO_MODE === 'true';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function normalizeIndianMobile(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function validateIndianMobile(value) {
  const digits = normalizeIndianMobile(value);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { valid: false, error: 'Enter a valid 10-digit Indian mobile number (starting with 6-9).' };
  }
  return { valid: true, value: digits };
}

export function validateEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true, value: email };
}

export function validateAge(value) {
  if (value === '' || value === null || value === undefined) {
    return { valid: false, error: 'Age is required.' };
  }
  const age = Number(value);
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return { valid: false, error: 'Age must be a whole number between 0 and 120.' };
  }
  return { valid: true, value: age };
}

export function validatePassword(value) {
  const pw = String(value ?? '');
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return { valid: false, error: 'Password must be at least 8 characters with a letter and a number.' };
  }
  return { valid: true };
}

// "09:30 AM" / "9:30" / "14:00" -> minutes since midnight, or null
export function parseTimeToMinutes(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim().toUpperCase();
  const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (min > 59) return null;
  if (m[3] === 'PM' && h < 12) h += 12;
  if (m[3] === 'AM' && h === 12) h = 0;
  if (h > 23) return null;
  return h * 60 + min;
}

export function minutesToTimeLabel(total) {
  let h = Math.floor(total / 60);
  const min = total % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 === 0 ? 12 : h % 12;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')} ${suffix}`;
}

// availableDays examples: "Monday - Saturday", "Tuesday - Sunday",
// "Mon, Wed, Fri", ["Monday","Wednesday"], "All Days"
export function doctorAvailableOnDay(doctor, dateObj) {
  if (!doctor || !dateObj) return false;
  const raw = doctor.availableDays ?? doctor.days ?? doctor.workingDays;
  if (!raw) return true; // no roster data: don't block on unknown
  const dayIdx = dateObj.getDay();
  const dayName = DAY_NAMES[dayIdx];

  if (Array.isArray(raw)) {
    return raw.some((d) => String(d).trim().toLowerCase().startsWith(dayName.slice(0, 3).toLowerCase()));
  }
  const text = String(raw).trim();
  if (/all\s*days|every\s*day|daily/i.test(text)) return true;

  const range = text.match(/([A-Za-z]+)\s*[-–—to]+\s*([A-Za-z]+)/);
  if (range && !text.includes(',')) {
    const start = DAY_NAMES.findIndex((d) => d.toLowerCase().startsWith(range[1].slice(0, 3).toLowerCase()));
    const end = DAY_NAMES.findIndex((d) => d.toLowerCase().startsWith(range[2].slice(0, 3).toLowerCase()));
    if (start >= 0 && end >= 0) {
      if (start <= end) return dayIdx >= start && dayIdx <= end;
      return dayIdx >= start || dayIdx <= end; // wraps week, e.g. Saturday - Tuesday
    }
  }
  return text
    .split(/[,/&]/)
    .some((d) => d.trim().toLowerCase().startsWith(dayName.slice(0, 3).toLowerCase()));
}

// availableTime example: "09:00 AM - 01:00 PM"
export function doctorHours(doctor) {
  const raw = doctor?.availableTime ?? doctor?.timings ?? doctor?.opTimings;
  if (!raw) return null;
  const parts = String(raw).split(/\s*[-–—]\s*/);
  if (parts.length < 2) return null;
  const start = parseTimeToMinutes(parts[0]);
  const end = parseTimeToMinutes(parts[1]);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

export function isDoctorOnLeave(doctor, dateStr) {
  const leaves = doctor?.leaveDates ?? doctor?.unavailableDates ?? doctor?.leaves;
  if (!Array.isArray(leaves)) return false;
  return leaves.some((d) => String(d).slice(0, 10) === dateStr);
}

function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Generate bookable slots for a doctor on a date, marking booked/full/past.
export function generateSlots(doctor, dateStr, bookings = [], slotMinutes = 30, now = new Date()) {
  const hours = doctorHours(doctor) || { start: 9 * 60, end: 13 * 60 };
  const dateObj = new Date(`${dateStr}T00:00:00`);
  const capacity = Number(doctor?.slotCapacity ?? doctor?.capacityPerSlot ?? 1) || 1;
  const slots = [];
  for (let t = hours.start; t < hours.end; t += slotMinutes) {
    const label = minutesToTimeLabel(t);
    const bookedCount = (bookings || []).filter(
      (b) =>
        b &&
        String(b.doctorId) === String(doctor?._id) &&
        String(b.date).slice(0, 10) === dateStr &&
        parseTimeToMinutes(b.time ?? b.slotTime) === t &&
        !/cancel/i.test(String(b.status || ''))
    ).length;
    const slotDateTime = new Date(dateObj);
    slotDateTime.setMinutes(t);
    slots.push({
      time: label,
      minutes: t,
      bookedCount,
      capacity,
      isFull: bookedCount >= capacity,
      isPast: slotDateTime <= now,
    });
  }
  return slots;
}

// Central booking gate. Returns {valid:true} or {valid:false,error}.
export function validateBookingSlot({ doctor, date, time, bookings = [], excludeBookingId = null, now = new Date() } = {}) {
  if (!doctor) return { valid: false, error: 'Please select a doctor.' };
  if (!date) return { valid: false, error: 'Please select an appointment date.' };
  if (!time) return { valid: false, error: 'Please select a time slot before continuing.' };

  const dateStr = String(date).slice(0, 10);
  const dateObj = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dateObj.getTime())) return { valid: false, error: 'Invalid appointment date.' };

  const todayStr = toDateStr(now);
  if (dateStr < todayStr) return { valid: false, error: 'Appointment date cannot be in the past.' };

  const slotMinutes = parseTimeToMinutes(time);
  if (slotMinutes === null) return { valid: false, error: 'Invalid time slot.' };

  if (dateStr === todayStr) {
    const slotDateTime = new Date(dateObj);
    slotDateTime.setMinutes(slotMinutes);
    if (slotDateTime <= now) return { valid: false, error: 'That time slot has already passed. Please pick a later slot.' };
  }

  if (!doctorAvailableOnDay(doctor, dateObj)) {
    return { valid: false, error: `${doctor.doctorName || 'This doctor'} is not available on ${DAY_NAMES[dateObj.getDay]}s (${doctor.availableDays || 'see roster'}).` };
  }

  if (isDoctorOnLeave(doctor, dateStr)) {
    return { valid: false, error: 'Doctor is on leave on the selected date. Please pick another date.' };
  }

  const hours = doctorHours(doctor);
  if (hours && (slotMinutes < hours.start || slotMinutes >= hours.end)) {
    return { valid: false, error: `Slot is outside doctor hours (${doctor.availableTime}).` };
  }

  const capacity = Number(doctor.slotCapacity ?? doctor.capacityPerSlot ?? 1) || 1;
  const clashCount = (bookings || []).filter(
    (b) =>
      b &&
      String(b.doctorId) === String(doctor._id) &&
      String(b.date).slice(0, 10) === dateStr &&
      parseTimeToMinutes(b.time ?? b.slotTime) === slotMinutes &&
      !/cancel/i.test(String(b.status || '')) &&
      String(b._id) !== String(excludeBookingId)
  ).length;
  if (clashCount >= capacity) {
    return { valid: false, error: 'That slot is already booked. Please choose another slot.' };
  }

  // Daily cap from doctor data (maxPatients) when present
  const maxPatients = Number(doctor.maxPatients);
  if (Number.isFinite(maxPatients) && maxPatients > 0) {
    const dayCount = (bookings || []).filter(
      (b) =>
        b &&
        String(b.doctorId) === String(doctor._id) &&
        String(b.date).slice(0, 10) === dateStr &&
        !/cancel/i.test(String(b.status || '')) &&
        String(b._id) !== String(excludeBookingId)
    ).length;
    if (dayCount >= maxPatients) {
      return { valid: false, error: 'Doctor is fully booked for this date. Please pick another date.' };
    }
  }

  return { valid: true };
}

export function maskPhone(value) {
  const digits = normalizeIndianMobile(value);
  if (digits.length !== 10) return '••••••••••';
  return `••••••${digits.slice(-4)}`;
}

export function reportingTime(timeLabel, earlyMinutes = 30) {
  const mins = parseTimeToMinutes(timeLabel);
  if (mins === null) return '';
  return minutesToTimeLabel(Math.max(0, mins - earlyMinutes));
}
