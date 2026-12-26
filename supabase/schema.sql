-- CarePulse OP — Phase 1 backend schema (Supabase / Postgres)
-- Paste this whole file into Supabase Dashboard > SQL Editor > Run.
-- Safe to run again (idempotent). No keys or passwords are in this file.

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'patient' check (role in ('patient', 'hospital', 'admin')),
  name text not null default '',
  mobile text,
  email text,
  date_of_birth date,
  gender text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text,
  mobile text,
  city text,
  state text,
  address text,
  pin_code text,
  established_year int,
  facilities jsonb not null default '[]'::jsonb,
  op_fee numeric(10,2),
  slot_duration_minutes int not null default 15,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals (id) on delete cascade,
  name text not null,
  specialization text,
  qualification text,
  experience_years int,
  languages text,
  fee numeric(10,2),
  working_days jsonb not null default '[]'::jsonb,
  start_time time,
  end_time time,
  slot_duration_minutes int not null default 15,
  daily_cap int,
  status text not null default 'active' check (status in ('active', 'inactive', 'on_leave')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references auth.users (id) on delete cascade,
  hospital_id uuid references public.hospitals (id) on delete set null,
  doctor_id uuid references public.doctors (id) on delete set null,
  -- Name snapshots: local/sample hospitals & doctors have no backend uuid yet (Phase 1b maps them).
  hospital_name text,
  doctor_name text,
  patient_name text,
  patient_mobile text,
  appointment_date date not null,
  slot_time text not null,
  token text,
  status text not null default 'confirmed' check (status in ('confirmed', 'checked_in', 'completed', 'cancelled', 'no_show')),
  fee numeric(10,2),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'pay_at_counter')),
  local_booking_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Indexes / double-booking protection ----------

create index if not exists idx_profiles_mobile on public.profiles (mobile);
create index if not exists idx_hospitals_status_city on public.hospitals (status, city);
create index if not exists idx_hospitals_owner on public.hospitals (owner_id);
create index if not exists idx_doctors_hospital on public.doctors (hospital_id, status);
create index if not exists idx_appointments_patient on public.appointments (patient_id, appointment_date desc);
create index if not exists idx_appointments_hospital_date on public.appointments (hospital_id, appointment_date);
create index if not exists idx_appointments_doctor_date on public.appointments (doctor_id, appointment_date);

-- One active booking per doctor + date + slot. Works with real doctor uuids
-- and, during Phase 1, with doctor/hospital name snapshots.
create unique index if not exists uq_appointments_active_slot
  on public.appointments (
    coalesce(doctor_id::text, lower(coalesce(doctor_name, ''))),
    coalesce(hospital_id::text, lower(coalesce(hospital_name, ''))),
    appointment_date,
    slot_time
  )
  where status in ('confirmed', 'checked_in');

-- ---------- updated_at helper ----------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_hospitals_updated on public.hospitals;
create trigger trg_hospitals_updated before update on public.hospitals
  for each row execute function public.set_updated_at();

drop trigger if exists trg_doctors_updated on public.doctors;
create trigger trg_doctors_updated before update on public.doctors
  for each row execute function public.set_updated_at();

drop trigger if exists trg_appointments_updated on public.appointments;
create trigger trg_appointments_updated before update on public.appointments
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------

alter table public.profiles enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;

-- profiles: each user sees/edits only their own row.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id and role = 'patient');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = 'patient');

-- hospitals: public can read APPROVED hospitals only; owners manage their own.
drop policy if exists "hospitals_public_read_approved" on public.hospitals;
create policy "hospitals_public_read_approved" on public.hospitals
  for select to anon, authenticated using (status = 'approved');

drop policy if exists "hospitals_owner_read_own" on public.hospitals;
create policy "hospitals_owner_read_own" on public.hospitals
  for select to authenticated using (auth.uid() = owner_id);

drop policy if exists "hospitals_owner_insert" on public.hospitals;
create policy "hospitals_owner_insert" on public.hospitals
  for insert to authenticated
  with check (auth.uid() = owner_id and status = 'pending');

drop policy if exists "hospitals_owner_update" on public.hospitals;
create policy "hospitals_owner_update" on public.hospitals
  for update to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- doctors: public reads active doctors of approved hospitals; hospital owner manages.
drop policy if exists "doctors_public_read" on public.doctors;
create policy "doctors_public_read" on public.doctors
  for select to anon, authenticated
  using (
    status = 'active'
    and exists (
      select 1 from public.hospitals h
      where h.id = doctors.hospital_id and h.status = 'approved'
    )
  );

drop policy if exists "doctors_owner_all" on public.doctors;
create policy "doctors_owner_all" on public.doctors
  for all to authenticated
  using (
    exists (
      select 1 from public.hospitals h
      where h.id = doctors.hospital_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.hospitals h
      where h.id = doctors.hospital_id and h.owner_id = auth.uid()
    )
  );

-- appointments: patients manage their own; hospital owners read/update theirs.
drop policy if exists "appointments_patient_select" on public.appointments;
create policy "appointments_patient_select" on public.appointments
  for select to authenticated using (auth.uid() = patient_id);

drop policy if exists "appointments_patient_insert" on public.appointments;
create policy "appointments_patient_insert" on public.appointments
  for insert to authenticated with check (auth.uid() = patient_id);

drop policy if exists "appointments_patient_update" on public.appointments;
create policy "appointments_patient_update" on public.appointments
  for update to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

drop policy if exists "appointments_hospital_select" on public.appointments;
create policy "appointments_hospital_select" on public.appointments
  for select to authenticated
  using (
    hospital_id is not null
    and exists (
      select 1 from public.hospitals h
      where h.id = appointments.hospital_id and h.owner_id = auth.uid()
    )
  );

drop policy if exists "appointments_hospital_update" on public.appointments;
create policy "appointments_hospital_update" on public.appointments
  for update to authenticated
  using (
    hospital_id is not null
    and exists (
      select 1 from public.hospitals h
      where h.id = appointments.hospital_id and h.owner_id = auth.uid()
    )
  )
  with check (
    hospital_id is not null
    and exists (
      select 1 from public.hospitals h
      where h.id = appointments.hospital_id and h.owner_id = auth.uid()
    )
  );

-- Admin access: use the Supabase dashboard / service_role key on a server only.
-- There is deliberately NO public admin policy.
