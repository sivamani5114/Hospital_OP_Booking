# CarePulse OP — Fixes & App Upgrade (2026-12-26)

Original project: `D:\project0\hospital-op-booking` (React + Vite + Tailwind).
Backup taken before changes: `D:\project0\hospital-op-booking-backup-2026-12-26`.
No files were deleted. Older duplicate components under `src/components/`
(AdminPortal/HospitalPortal/PatientPortal/Header/LoginPage) are unused by
`App.jsx` and were left untouched.

## Run it
```bat
cd D:\project0\hospital-op-booking
npm install
npm run dev
```
Open the local URL Vite prints (port 3000). Production build: `npm run build`.
Deploy: push/deploy as before (Vercel). After deploying, set the environment
variable below in Vercel, then redeploy.

## Required environment variables (Vercel → Settings → Environment Variables)
- `FAST2SMS_API_KEY` — SMS OTP key. It was previously hardcoded in
  `api/send-otp.js`; it now reads from the environment. **Rotate/regenerate
  that Fast2SMS key** because the old value was in source code, then put the
  new value in Vercel. Until this is set, `/api/send-otp` returns
  "SMS service is not configured."
- `VITE_DEMO_MODE` — optional. Leave unset/false for production. Only set
  `true` for a labelled demo build (seeds demo accounts/bookings).

## Safety / correctness fixes
- Removed public Demo/Instant Login cards (Patient, Hospital Desk and
  Super Admin) from all login pages, including the displayed credentials.
- Removed universal/backdoor passwords from `AuthContext` login; a user now
  logs in only with their own registered password.
- Demo accounts and stale demo bookings are no longer seeded in production,
  and previously seeded demo users/bookings are purged from localStorage.
  (Demo seeding only happens with `VITE_DEMO_MODE=true`.)
- Session object stored in localStorage no longer contains the password.
- Unknown account roles no longer fall through to the Admin Portal.
- Shared validation (`src/utils/validation.js`): age must be a whole number
  0–120 (999 rejected), Indian mobile 10 digits starting 6–9 (+91/0 ok),
  email format, password ≥8 chars with letter+number (registration).
- Booking slot rules enforced in the slot picker, before payment, at payment
  confirmation, and again inside `DbContext.createBooking`:
  slot required (no pre-selected slot), past dates/times blocked, doctor
  unavailable days blocked (e.g. Sunday for a Mon–Sat doctor; Sunday allowed
  for a Tue–Sun doctor), out-of-doctor-hours slots blocked, doctor leave
  dates blocked (when `leaveDates` data exists), double-booking blocked
  (cancelled slots reusable), daily `maxPatients` cap enforced.
  Slot picker now generates slots from each doctor's `availableDays` /
  `availableTime` instead of fixed 08:00–19:00 slots for everyone, and marks
  FULL / PAST / OFF states.
- Double-payment guard (ref + disabled pay button) so rapid clicks cannot
  create duplicate bookings.
- Payment is clearly labelled **Demo/simulated** everywhere (no real money
  collected, "do not enter real card/UPI PIN"); removed fake trust claims
  (256-bit/RBI/NPCI/100% encrypted, NABH Verified, Zero Queues, 100+ cities).
  Fee breakup + cancellation policy text shown at checkout.
- OTP hygiene: OTP values are no longer stored in WhatsApp/SMS dispatch logs,
  no longer shown in the Admin WhatsApp Logs table (masked), no longer
  prefilled/displayed in the payment gateway, and `/api/send-otp` no longer
  logs OTPs, no longer returns raw provider responses, validates phone/OTP,
  and reads its API key from `FAST2SMS_API_KEY`.
- Ticket now shows queue token (T-1, T-2… per doctor/day), booking ID,
  transaction reference, reporting time (30 min early), hospital address,
  honest payment status (Pay at Counter vs demo online), and an offline QR
  code (bundled generator, no external service).
- Doctor search: "No doctors found" empty state with Clear filters (Home and
  Search), specialty filter only lists specialties that exist, inactive
  doctors hidden, city filter/count now reflects cities that actually have
  approved hospitals (no more "127 Cities").
- Added Privacy / Terms / Refund & Cancellation / Contact pages (draft,
  marked "review before launch", contact details to be filled) with footer
  links on every screen.

## App-like (PWA) upgrade
- `public/manifest.webmanifest` + generated icons (192/512/maskable/apple),
  theme-color and mobile-web-app meta tags — installable on Android Chrome
  ("Add to Home screen") when served over HTTPS (e.g. Vercel).
- `public/sw.js` service worker (registered in production only): app-shell
  cache for offline opening; `/api/` is never cached.
- Mobile bottom navigation (Home / Patient / Hospital / Help, or
  My Portal / Help / Logout when signed in), safe-area padding,
  touch-friendly targets, 16px inputs on mobile (no iOS zoom).
- Still works as a normal website on desktop.

## Verification (on VM copy)
- `npm install` + `npm run build`: **passed** (only the pre-existing
  >500 kB chunk-size warning).
- `node tests/validation.test.js`: **21/21 passed** (age 999, mobile/email/
  password, missing slot, past date/time, Sunday rules both ways,
  out-of-hours, double-booking, cancelled-slot reuse, leave, daily cap,
  slot generation, QR encode).
- Dist smoke check: manifest, service worker, icons and favicon present;
  demo-login UI and displayed-OTP text absent from the built bundle.
- The app was **not** run on the Windows PC (no shell access there); run
  `npm run dev` locally or redeploy to Vercel to see it live.

## Known limitations (still needed for real launch)
- Accounts, appointments, queue and notifications still live in browser
  `localStorage` (one browser/device). Real launch needs a backend for auth
  (hashed passwords, server-side role checks — especially Admin), shared
  appointments with atomic slot booking, and OTP verification server-side
  (OTP is currently generated/checked in the browser).
- Online payment is simulated. Connect a hosted gateway (e.g. Razorpay)
  with server-side webhook verification before collecting real money; never
  collect card/UPI PINs in this UI.
- Sample hospitals/doctors are still seeded directory data; replace with
  real, consented data. Legal pages are drafts needing review and real
  contact/grievance details.
- Rotate secrets that were ever in source/shared files: the Fast2SMS key
  (above) and the MongoDB password from the earlier wrong ZIP's `.env`.

## Update 2026-12-26 (scroll fix + registration OTP removal)
- Scroll: `overflow-x:hidden` on html/body/#root (which turns body into a
  scroll container and traps page scrolling, esp. mobile) replaced with
  `overflow-x:clip` (hidden fallback on body only), `overflow-y:auto/visible`,
  height auto; removed `overflow-x-hidden` classes from index.html body/#root;
  `background-attachment:fixed` -> `scroll`; `overscroll-behavior-y:none` ->
  `auto` (+ `-webkit-overflow-scrolling:touch`); removed nested
  `overflow-y-auto` + `min-h-[calc(100vh-65px)]`/`min-h-screen` traps from
  PatientRegister, HospitalRegister and common/Register page containers and
  their sticky sub-headers, so the whole page scrolls normally. Modal/dropdown
  internal scroll kept. Mobile bottom-nav padding already present in CSS.
- OTP removed from registration: PatientRegister, HospitalRegister and
  common/Register (patient + hospital) no longer show Send OTP / OTP input /
  Verify OTP, and submit is no longer blocked on phone verification. Submit
  now validates the Indian mobile format (10 digits starting 6-9) directly;
  hospital submit also keeps the duplicate-phone check. OTP state, timer,
  handlers and SMS/WhatsApp OTP imports removed from those files.
  Forgot Password OTP (`auth/ForgotPasswordModal.jsx`) intentionally kept.
- Patient Full Residential Address remains Optional (no `required`).
- Verified: `npm run build` passed; bundle has 0x "Send OTP", 1x "Verify OTP"
  (Forgot Password only), "Full Residential Address (Optional)" present;
  dist served locally returned HTTP 200 and built CSS contains the scroll fixes.
