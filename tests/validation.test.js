// Run: node tests/validation.test.js
import assert from 'node:assert';
import {
  validateAge, validateIndianMobile, validateEmail, validatePassword,
  validateBookingSlot, generateSlots, doctorAvailableOnDay, maskPhone, reportingTime,
} from '../src/utils/validation.js';
import MedCareQR from '../src/utils/qrcode.js';

let passed = 0;
const t = (name, fn) => { fn(); passed += 1; console.log('ok -', name); };

// Fixed "now": Monday 2026-12-28 08:00 local
const now = new Date(2026, 11, 28, 8, 0, 0);
const monSat = { _id: 'doc-1', doctorName: 'Dr A', availableDays: 'Monday - Saturday', availableTime: '09:00 AM - 01:00 PM', maxPatients: 20 };
const tueSun = { _id: 'doc-4', doctorName: 'Dr D', availableDays: 'Tuesday - Sunday', availableTime: '04:00 PM - 08:00 PM', maxPatients: 15 };

t('age 999 rejected', () => assert.equal(validateAge(999).valid, false));
t('age 28 ok, -1/12.5 rejected', () => {
  assert.equal(validateAge(28).valid, true);
  assert.equal(validateAge(-1).valid, false);
  assert.equal(validateAge(12.5).valid, false);
  assert.equal(validateAge('').valid, false);
});
t('mobile validation', () => {
  assert.equal(validateIndianMobile('9876543210').valid, true);
  assert.equal(validateIndianMobile('+91 98765 43210').valid, true);
  assert.equal(validateIndianMobile('09876543210').valid, true);
  assert.equal(validateIndianMobile('1234567890').valid, false);
  assert.equal(validateIndianMobile('98765').valid, false);
});
t('email validation', () => {
  assert.equal(validateEmail('a@b.co').valid, true);
  assert.equal(validateEmail('not-an-email').valid, false);
});
t('password validation', () => {
  assert.equal(validatePassword('abcd1234').valid, true);
  assert.equal(validatePassword('short1').valid, false);
  assert.equal(validatePassword('onlyletters').valid, false);
});
t('missing slot blocked', () => {
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '', now }).valid, false);
});
t('past date blocked', () => {
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-27', time: '10:00 AM', now }).valid, false);
});
t('past time today blocked', () => {
  const later = new Date(2026, 11, 28, 11, 0, 0);
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '09:30 AM', now: later }).valid, false);
});
t('Sunday blocked for Mon-Sat doctor (2027-01-03 is Sunday)', () => {
  assert.equal(new Date(2027, 0, 3).getDay(), 0);
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2027-01-03', time: '10:00 AM', now }).valid, false);
});
t('Sunday allowed for Tue-Sun doctor', () => {
  assert.equal(validateBookingSlot({ doctor: tueSun, date: '2027-01-03', time: '05:00 PM', now }).valid, true);
});
t('Monday blocked for Tue-Sun doctor', () => {
  assert.equal(validateBookingSlot({ doctor: tueSun, date: '2026-12-28', time: '05:00 PM', now }).valid, false);
});
t('out-of-hours blocked', () => {
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '08:00 AM', now }).valid, false);
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '04:00 PM', now }).valid, false);
});
t('valid slot passes', () => {
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '09:30 AM', now }).valid, true);
});
t('double booking blocked', () => {
  const bookings = [{ _id: 'b1', doctorId: 'doc-1', date: '2026-12-28', time: '09:30 AM', status: 'Confirmed' }];
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '09:30 AM', bookings, now }).valid, false);
});
t('cancelled slot reusable', () => {
  const bookings = [{ _id: 'b1', doctorId: 'doc-1', date: '2026-12-28', time: '09:30 AM', status: 'Cancelled' }];
  assert.equal(validateBookingSlot({ doctor: monSat, date: '2026-12-28', time: '09:30 AM', bookings, now }).valid, true);
});
t('leave date blocked', () => {
  const doc = { ...monSat, leaveDates: ['2026-12-29'] };
  assert.equal(validateBookingSlot({ doctor: doc, date: '2026-12-29', time: '10:00 AM', now }).valid, false);
});
t('daily maxPatients cap', () => {
  const doc = { ...monSat, maxPatients: 1 };
  const bookings = [{ _id: 'b1', doctorId: 'doc-1', date: '2026-12-28', time: '09:00 AM', status: 'Confirmed' }];
  assert.equal(validateBookingSlot({ doctor: doc, date: '2026-12-28', time: '10:00 AM', bookings, now }).valid, false);
});
t('generateSlots respects hours + booked + past', () => {
  const bookings = [{ _id: 'b1', doctorId: 'doc-1', date: '2026-12-28', time: '09:30 AM', status: 'Confirmed' }];
  const slots = generateSlots(monSat, '2026-12-28', bookings, 30, now);
  assert.equal(slots[0].time, '09:00 AM');
  assert.equal(slots[slots.length - 1].time, '12:30 PM');
  assert.equal(slots.find((s) => s.time === '09:30 AM').isFull, true);
});
t('doctorAvailableOnDay ranges', () => {
  assert.equal(doctorAvailableOnDay(monSat, new Date(2026, 11, 28)), true); // Monday
  assert.equal(doctorAvailableOnDay(monSat, new Date(2027, 0, 3)), false); // Sunday
});
t('maskPhone + reportingTime', () => {
  assert.equal(maskPhone('9876543210'), '••••••3210');
  assert.equal(reportingTime('09:30 AM'), '09:00 AM');
});
t('QR encodes ticket payload', () => {
  const { matrix, version } = MedCareQR.encode('CarePulseOP|OP-BK-1234|T-1|2026-12-28|09:30 AM');
  assert.ok(matrix.length >= 21 && version >= 1);
});

console.log(`\n${passed}/${passed} tests passed`);
