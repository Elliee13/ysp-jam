import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";
import { initSiteShell, renderStatus, setButtonLoading } from "./ui.js";

initSiteShell("volunteer");

const form = document.querySelector("[data-volunteer-form]");
const statusElement = document.querySelector("[data-volunteer-status]");
const submitButton = document.querySelector("[data-volunteer-submit]");

function getField(formData, name) {
  return String(formData.get(name) || "").trim();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  const normalized = value.replace(/[^\d+]/g, "");
  const digits = normalized.replace(/\D/g, "");

  if (normalized.includes("+") && !normalized.startsWith("+")) {
    return false;
  }

  return digits.length >= 7 && digits.length <= 15;
}

function validateVolunteerForm(formData) {
  const fullName = getField(formData, "full_name");
  const email = getField(formData, "email");
  const phone = getField(formData, "phone");
  const chapterInterest = getField(formData, "chapter_interest");

  if (!fullName || !email || !phone || !chapterInterest) {
    return "Please complete all required fields.";
  }

  if (!isValidEmail(email)) {
    return "Please enter a valid email address.";
  }

  if (!isValidPhone(phone)) {
    return "Please enter a valid phone number.";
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
    const validationMessage = validateVolunteerForm(formData);

    if (validationMessage) {
      renderStatus(statusElement, "error", validationMessage);
      return;
    }

    const payload = {
      full_name: getField(formData, "full_name"),
      email: getField(formData, "email"),
      phone: getField(formData, "phone"),
      chapter_interest: getField(formData, "chapter_interest"),
    };

    try {
      setButtonLoading(submitButton, true, "Submitting...");
      renderStatus(statusElement, "info", "Submitting your volunteer registration...");

      const { error } = await getSupabaseClient().from("volunteers").insert(payload);

      if (error) {
        throw error;
      }

      form.reset();
      renderStatus(statusElement, "success", "Volunteer registration submitted successfully.");
    } catch (error) {
      renderStatus(statusElement, "error", error.message || "Unable to submit your registration.");
    } finally {
      setButtonLoading(submitButton, false, "Submit Volunteer Registration");
    }
  });
}
