import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";

let cachedProfile = null;
let cachedProfileUserId = null;
let cachedProfilePromise = null;

function wait(delayMs) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}

function getLoginPath() {
  return "/login.html";
}

function clearProfileCache() {
  cachedProfile = null;
  cachedProfileUserId = null;
  cachedProfilePromise = null;
}

async function fetchProfileByUserId(userId) {
  const supabase = getSupabaseClient();

  if (!supabase || !userId) {
    return null;
  }

  if (cachedProfile && cachedProfileUserId === userId) {
    return cachedProfile;
  }

  if (cachedProfilePromise && cachedProfileUserId === userId) {
    return cachedProfilePromise;
  }

  cachedProfileUserId = userId;
  cachedProfilePromise = (async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data, error } = await supabase
        .from("users")
        .select("id, email, role, chapter_id")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (data) {
        cachedProfile = data;
        return data;
      }

      await wait(250);
    }

    cachedProfile = null;
    return null;
  })();

  try {
    return await cachedProfilePromise;
  } finally {
    cachedProfilePromise = null;
  }
}

export function isAuthenticatedRoute(pathname = window.location.pathname) {
  return pathname.endsWith("/admin-dashboard.html") || pathname.endsWith("/chapter-dashboard.html");
}

export async function getSession() {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user || null;
}

export async function getCurrentProfile() {
  const user = await getCurrentUser();

  if (!user) {
    clearProfileCache();
    return null;
  }

  return fetchProfileByUserId(user.id);
}

export async function getCurrentRole() {
  const profile = await getCurrentProfile();
  return profile?.role || null;
}

export async function getCurrentChapterId() {
  const profile = await getCurrentProfile();
  return profile?.chapter_id || null;
}

export async function getAuthContext() {
  const session = await getSession();
  const user = session?.user || null;
  const profile = user ? await fetchProfileByUserId(user.id) : null;

  return {
    session,
    user,
    profile,
    role: profile?.role || null,
    chapterId: profile?.chapter_id || null,
  };
}

export async function signInWithPassword(email, password) {
  const supabase = getSupabaseClient();

  if (!supabase || !isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  clearProfileCache();
  return data;
}

export async function signOut() {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return;
  }

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  clearProfileCache();
}

export function redirectTo(path) {
  window.location.replace(path);
}

export function getRoleHomePath(role) {
  return role === "admin" ? "/admin-dashboard.html" : "/chapter-dashboard.html";
}

export async function redirectToRoleHome() {
  const role = await getCurrentRole();

  if (!role) {
    redirectTo(getLoginPath());
    return null;
  }

  const path = getRoleHomePath(role);
  redirectTo(path);
  return path;
}

export async function requireAuth(expectedRole) {
  if (!isSupabaseConfigured()) {
    redirectTo(`${getLoginPath()}?reason=config`);
    return null;
  }

  const auth = await getAuthContext();

  if (!auth.session || !auth.user) {
    redirectTo(`${getLoginPath()}?reason=auth`);
    return null;
  }

  if (!auth.profile || !auth.role) {
    redirectTo(`${getLoginPath()}?reason=profile`);
    return null;
  }

  if (expectedRole && auth.role !== expectedRole) {
    redirectTo(getRoleHomePath(auth.role));
    return null;
  }

  return auth;
}

export async function redirectIfAuthenticated() {
  const auth = await getAuthContext();

  if (auth.session && auth.role) {
    redirectTo(getRoleHomePath(auth.role));
    return true;
  }

  return false;
}

export function onAuthStateChange(callback) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return { data: { subscription: { unsubscribe() {} } } };
  }

  return supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      clearProfileCache();
    }

    if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
      clearProfileCache();
    }

    callback(event, session);
  });
}
