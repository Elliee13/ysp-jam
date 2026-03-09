import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";
import { initSiteShell, renderStatus, setButtonLoading } from "./ui.js";

initSiteShell("membership");

const form = document.querySelector("[data-membership-form]");
const statusElement = document.querySelector("[data-membership-status]");
const submitButton = document.querySelector("[data-membership-submit]");

function getField(formData, name) {
  return String(formData.get(name) || "").trim();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateMembershipForm(formData) {
  const fullName = getField(formData, "full_name");
  const email = getField(formData, "email");
  const preferredChapter = getField(formData, "preferred_chapter");

  if (!fullName || !email || !preferredChapter) {
    return "Please complete all required fields.";
  }

  if (!isValidEmail(email)) {
    return "Please enter a valid email address.";
  }

  return "";
}

if (!isSupabaseConfigured()) {
  renderStatus(statusElement, "error", "Add your Supabase URL and anon key before using this form.");
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (submitButton?.disabled) {
      return;
    }

    if (!isSupabaseConfigured()) {
      renderStatus(statusElement, "error", "Supabase is not configured.");
      return;
    }

    const formData = new FormData(form);
    const validationMessage = validateMembershipForm(formData);

    if (validationMessage) {
      renderStatus(statusElement, "error", validationMessage);
      return;
    }

    const payload = {
      full_name: getField(formData, "full_name"),
      email: getField(formData, "email"),
      preferred_chapter: getField(formData, "preferred_chapter"),
    };

    try {
      setButtonLoading(submitButton, true, "Submitting...");
      renderStatus(statusElement, "info", "Submitting your membership registration...");

      const { error } = await getSupabaseClient().from("members").insert(payload);

      if (error) {
        throw error;
      }

      form.reset();
      renderStatus(statusElement, "success", "Membership registration submitted successfully.");
    } catch (error) {
      renderStatus(statusElement, "error", error.message || "Unable to submit your registration.");
    } finally {
      setButtonLoading(submitButton, false, "Submit Membership Registration");
    }
  });
}
