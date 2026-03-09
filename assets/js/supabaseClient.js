let supabaseClient = null;

function readConfig() {
  const config = window.__APP_CONFIG__ || {};

  return {
    url: String(config.SUPABASE_URL || "").trim(),
    anonKey: String(config.SUPABASE_ANON_KEY || "").trim(),
  };
}

export function getPublicConfig() {
  return readConfig();
}

export function isSupabaseConfigured() {
  const { url, anonKey } = readConfig();
  return Boolean(url && anonKey);
}

export function assertSupabaseConfigured() {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY.");
  }
}

export function getSupabaseClient() {
  if (supabaseClient) {
    return supabaseClient;
  }

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("Supabase browser bundle is not loaded.");
  }

  const { url, anonKey } = readConfig();

  if (!url || !anonKey) {
    return null;
  }

  supabaseClient = window.supabase.createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return supabaseClient;
}
