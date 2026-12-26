// Phase 1 backend (Supabase). The client is created ONLY when both public
// env vars are set in Vercel / .env.local. When they are missing the app
// keeps using the existing localStorage flow, so the live site never breaks.
// The anon key is safe to expose in the browser ONLY because Row Level
// Security (see supabase/schema.sql) protects every table.
// NEVER put the service_role key in any VITE_ variable.
// The Supabase library is lazy-loaded so today's live bundle stays light
// until the backend is actually switched on.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isBackendConfigured = Boolean(url && anonKey);

let clientPromise = null;

export function getSupabase() {
  if (!isBackendConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(url, anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    );
  }
  return clientPromise;
}
