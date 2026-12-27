const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const isConfigured = Boolean(supabaseUrl && supabaseAnonKey && supabaseServiceRoleKey);

// Admin client (service role) — ONLY ever used on the backend.
// Never expose SUPABASE_SERVICE_ROLE_KEY to the frontend.
const supabaseAdmin = isConfigured
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

// Public anon client — used for auth sign-in/sign-up operations
const supabaseAnon = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

module.exports = {
  supabaseAdmin,
  supabaseAnon,
  isConfigured,
};
