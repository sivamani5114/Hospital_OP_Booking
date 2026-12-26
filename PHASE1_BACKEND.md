# CarePulse OP — Phase 1 Backend (Supabase) Setup

Bro, ee Phase 1 tho app ki real backend ready ayindi. Ippudu site old laga ne
work avutundi. Kindha steps complete chesthe patient login real database ki
connect avutundi — vere phone lo login chesina account untundi.

Total time: ~10 minutes. Cost: free (Supabase free plan).

## Step 1: Supabase account create chey

1. https://supabase.com open chey
2. "Start your project" → GitHub tho login avvu (nee GitHub account use chey)
3. "New project" click chey
4. Name: `carepulse-op` ani pettu
5. Database password: strong password pettu, safe ga note chesuko (evariki ivvaku)
6. Region: Mumbai (ap-south-1) select chey — India ki fast untundi
7. "Create new project" — 1–2 minutes wait chey

## Step 2: Database tables create chey

1. Supabase left menu lo **SQL Editor** open chey
2. Ee project lo `supabase/schema.sql` file open chesi, motham copy chey
3. SQL Editor lo paste chesi **Run** click chey
4. "Success" vasthe tables ready: profiles, hospitals, doctors, appointments

## Step 3: Rendu values copy chey

1. Supabase left menu kinda **Project Settings** → **API**
2. **Project URL** copy chey (example: `https://xxxxx.supabase.co`)
3. **anon public** key copy chey

⚠️ **service_role** key evariki ivvaku, ekkada paste cheyaku. Adi secret.
anon key matrame app lo use chestam — adi public ayina safe, endukante
database security rules (RLS) already schema lo pettamu.

## Step 4: Vercel lo values add chey

1. https://vercel.com → `hospital-op-booking` project open chey
2. **Settings** → **Environment Variables**
3. Rendu add chey:
   - Name: `VITE_SUPABASE_URL` — Value: Step 3 Project URL
   - Name: `VITE_SUPABASE_ANON_KEY` — Value: Step 3 anon public key
4. **Deployments** tab → latest deployment pakkana `...` → **Redeploy**

Redeploy ayyaka live link lo patient login **email + password** tho work
avutundi (mobile number profile lo save avutundi). Registration kuda real
database lo save avutundi.

Optional: Supabase **Authentication → Providers → Email** lo "Confirm email"
ON unte, register ayyaka email ki confirmation link vastundi, click chesake
login avuthundi. Easy ga undali ante OFF cheyochu, kani ON unte safe.

## Ippudu em work avutundi (Phase 1)

- ✅ Patient register / login / logout — real Supabase Auth (email + password)
- ✅ Patient profile database lo save (name, mobile, email, address...)
- ✅ Booking chesina appointment database ki sync avutundi
- ✅ Double booking database level lo block (same doctor + date + slot)
- ✅ Backend values lekunda site old local flow tho ne work avutundi

## Phase 1b (next)

- Hospital login/register backend ki marchadam
- Admin login backend + hospital approve system
- Hospitals/doctors list database nundi load cheyadam (sample data remove)
- Appointments hospital dashboard lo live ga chupinchadam

## Security notes

- Passwords ippudu Supabase secure ga store chestundi (browser lo kadu)
- Prathi patient tana data matrame chudagaladu (RLS rules)
- Hospital approve ayyake public lo kanipistundi
- Admin ki public access ledu — Supabase dashboard nundi matrame
