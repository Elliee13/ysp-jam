import {
  getCurrentRole,
  onAuthStateChange,
  redirectIfAuthenticated,
  redirectToRoleHome,
  signInWithPassword,
} from "./auth.js";
import { initSiteShell, renderStatus, setButtonLoading } from "./ui.js";
import { isSupabaseConfigured } from "./supabaseClient.js";

initSiteShell("login");

const form = document.querySelector("[data-login-form]");
const statusElement = document.querySelector("[data-login-status]");
const submitButton = document.querySelector("[data-login-submit]");

function applyRedirectReasonMessage() {
  const reason = new URLSearchParams(window.location.search).get("reason");

  if (reason === "auth") {
    renderStatus(statusElement, "error", "Please log in to access the dashboard.");
    return;
  }

  if (reason === "profile") {
    renderStatus(statusElement, "error", "Your account is missing a matching profile record.");
    return;
  }

  if (reason === "config") {
    renderStatus(statusElement, "error", "Supabase is not configured for this site.");
  }
}

async function initLoginPage() {
  if (!isSupabaseConfigured()) {
    renderStatus(statusElement, "error", "Add your Supabase project values before testing login.");
    if (submitButton) {
      submitButton.disabled = true;
    }
    return;
  }

  const redirected = await redirectIfAuthenticated();

  if (redirected) {
    return;
  }

  onAuthStateChange(async (event) => {
    if (event !== "SIGNED_IN") {
      return;
    }

    const role = await getCurrentRole();

    if (!role) {
      renderStatus(statusElement, "error", "Your account is missing a role in public.users.");
      return;
    }

    await redirectToRoleHome();
  });
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isSupabaseConfigured()) {
      renderStatus(statusElement, "error", "Supabase is not configured.");
      return;
    }

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "").trim();

    if (!email || !password) {
      renderStatus(statusElement, "error", "Email and password are required.");
      return;
    }

    try {
      setButtonLoading(submitButton, true, "Signing in...");
      renderStatus(statusElement, "info", "Signing in...");
      await signInWithPassword(email, password);
      await redirectToRoleHome();
    } catch (error) {
      renderStatus(statusElement, "error", error.message || "Unable to sign in.");
    } finally {
      setButtonLoading(submitButton, false, "Login");
    }
  });
}

applyRedirectReasonMessage();
initLoginPage();
