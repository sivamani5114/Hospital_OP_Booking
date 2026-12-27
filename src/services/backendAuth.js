import { getSupabase, isBackendConfigured } from '../lib/supabaseClient';

// Patient auth via Supabase Auth (email + password; mobile is stored in the
// profile). Phone OTP is intentionally not used: it needs a paid SMS
// provider and the user removed OTP from registration.
// Every function returns { success, ... } and no-ops cleanly with
// { success: false, backendConfigured: false } when env vars are missing.

export { isBackendConfigured };

function toAppUser(profile, authUser) {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  return {
    id: authUser.id,
    _id: authUser.id,
    fullName: profile?.name || meta.full_name || '',
    name: profile?.name || meta.full_name || '',
    phone: profile?.mobile || meta.mobile || '',
    mobile: profile?.mobile || meta.mobile || '',
    email: profile?.email || authUser.email || '',
    dateOfBirth: profile?.date_of_birth || meta.date_of_birth || '',
    gender: profile?.gender || meta.gender || '',
    address: profile?.address || meta.address || '',
    role: 'USER',
    backend: true,
  };
}

async function upsertProfile(authUser, patientData = {}) {
  const supabase = await getSupabase();
  const row = {
    id: authUser.id,
    role: 'patient',
    name: patientData.fullName || authUser.user_metadata?.full_name || '',
    mobile: patientData.phone || authUser.user_metadata?.mobile || null,
    email: (patientData.email || authUser.email || '').toLowerCase(),
    date_of_birth: patientData.dateOfBirth || authUser.user_metadata?.date_of_birth || null,
    gender: patientData.gender || authUser.user_metadata?.gender || null,
    address: patientData.address || authUser.user_metadata?.address || null,
  };
  const { data, error } = await supabase
    .from('profiles')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();
  if (error) return { profile: null, error };
  return { profile: data, error: null };
}

export async function fetchProfile(authUser) {
  const supabase = await getSupabase();
  if (!isBackendConfigured || !authUser) return null;
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();
  if (data) return data;
  // First login after email confirmation: create the profile from metadata.
  const { profile } = await upsertProfile(authUser);
  return profile;
}

function mapAuthError(rawMessage) {
  const msg = String(rawMessage || '');
  if (/rate limit/i.test(msg)) {
    return 'Email limit reached (Supabase free tier allows only a few signup emails/hour). Please wait and try again, or turn off Confirm Email / configure Custom SMTP in Supabase Auth settings.';
  }
  if (/already registered|already exists|user_already_exists/i.test(msg)) {
    return 'This email address is already registered. Please sign in instead.';
  }
  if (/email address.*invalid|invalid.*email/i.test(msg)) {
    return 'This email address was rejected by the server. Please enter a real email address (e.g. Gmail/Outlook).';
  }
  if (/email not confirmed/i.test(msg)) {
    return 'Your email is not confirmed yet. Check your inbox/spam folder for the confirmation link, or turn off Confirm Email in Supabase Auth settings.';
  }
  if (/invalid login credentials/i.test(msg)) {
    return 'Incorrect email or password.';
  }
  return msg || 'Authentication failed. Please try again.';
}

export async function signUpPatient(patientData) {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return { success: false, backendConfigured: false };
  const email = String(patientData.email || '').trim().toLowerCase();
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
  const { data, error } = await supabase.auth.signUp({
    email,
    password: patientData.password,
    options: {
      ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
      data: {
        full_name: patientData.fullName,
        mobile: patientData.phone,
        date_of_birth: patientData.dateOfBirth || null,
        gender: patientData.gender || null,
        address: patientData.address || null,
        role: 'patient',
      },
    },
  });
  if (error) return { success: false, error: mapAuthError(error.message) };
  // Supabase returns an empty identities array when email confirmation is ON
  // and the email already belongs to an existing account (prevents user enumeration).
  if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
    return { success: false, error: 'This email address is already registered. Please sign in instead.' };
  }
  // If email confirmation is ON, there is no session yet; profile is created
  // on first login from the metadata above. If OFF, we have a session now.
  let profile = null;
  if (data.session && data.user) {
    const res = await upsertProfile(data.user, patientData);
    profile = res.profile;
  }
  return {
    success: true,
    needsEmailConfirmation: !data.session,
    user: data.user ? toAppUser(profile, data.user) : null,
  };
}

export async function signInPatient(identifier, password) {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return { success: false, backendConfigured: false };
  const email = (identifier || '').trim().toLowerCase();
  if (!email.includes('@')) {
    return {
      success: false,
      error: 'Please login with your registered email address (backend login uses email + password).',
    };
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { success: false, error: mapAuthError(error.message) };
  const profile = await fetchProfile(data.user);
  return { success: true, user: toAppUser(profile, data.user) };
}

export async function signOutBackend() {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return { success: true, backendConfigured: false };
  const { error } = await supabase.auth.signOut();
  return error ? { success: false, error: error.message } : { success: true };
}

export async function getBackendSessionUser() {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return null;
  const { data } = await supabase.auth.getSession();
  const authUser = data?.session?.user;
  if (!authUser) return null;
  const profile = await fetchProfile(authUser);
  return toAppUser(profile, authUser);
}

// callback(appUserOrNull). Returns an unsubscribe function.
export function onBackendAuthChange(callback) {
  if (!isBackendConfigured) return () => {};
  let subscription = null;
  let cancelled = false;
  getSupabase().then((supabase) => {
    if (cancelled || !supabase) return;
    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const authUser = session?.user;
      if (!authUser) { callback(null); return; }
      const profile = await fetchProfile(authUser);
      callback(toAppUser(profile, authUser));
    });
    subscription = data?.subscription;
  }).catch(() => {});
  return () => { cancelled = true; subscription?.unsubscribe(); };
}
