import { getSupabaseClient } from "./supabaseClient.js";
import { requireAuth, signOut } from "./auth.js";
import {
  escapeHtml,
  formatDate,
  initSiteShell,
  isValidEmail,
  renderCollectionState,
  renderStatus,
  setButtonLoading,
} from "./ui.js";

initSiteShell("");

const statusElement = document.querySelector("[data-chapter-dashboard-status]");
const emailElement = document.querySelector("[data-chapter-email]");
const roleElement = document.querySelector("[data-chapter-role]");
const chapterMetaElement = document.querySelector("[data-assigned-chapter]");
const chapterDetailsElement = document.querySelector("[data-chapter-details]");
const updatesElement = document.querySelector("[data-chapter-updates]");
const chapterEditSection = document.querySelector("[data-chapter-edit-section]");
const chapterEditForm = document.querySelector("[data-chapter-edit-form]");
const chapterEditStatusElement = document.querySelector("[data-chapter-edit-status]");
const chapterSaveButton = document.querySelector("[data-chapter-save-button]");
const logoutButton = document.querySelector("[data-logout-button]");

let assignedChapterId = null;

function getSupabase() {
  return getSupabaseClient();
}

function getChapterEditPayload() {
  const formData = new FormData(chapterEditForm);

  return {
    name: String(formData.get("name") || "").trim(),
    location: String(formData.get("location") || "").trim(),
    chapter_head: String(formData.get("chapter_head") || "").trim(),
    contact_email: String(formData.get("contact_email") || "").trim(),
    description: String(formData.get("description") || "").trim() || null,
  };
}

function validateChapterPayload(payload) {
  if (!payload.name || !payload.location || !payload.chapter_head || !payload.contact_email) {
    return "Name, location, chapter head, and contact email are required.";
  }

  if (!isValidEmail(payload.contact_email)) {
    return "Please enter a valid contact email.";
  }

  return "";
}

function populateChapterEditForm(chapter) {
  if (!chapterEditForm) {
    return;
  }

  chapterEditForm.elements.name.value = chapter.name || "";
  chapterEditForm.elements.location.value = chapter.location || "";
  chapterEditForm.elements.chapter_head.value = chapter.chapter_head || "";
  chapterEditForm.elements.contact_email.value = chapter.contact_email || "";
  chapterEditForm.elements.description.value = chapter.description || "";
}

function renderAssignedChapter(chapter) {
  if (!chapterDetailsElement) {
    return;
  }

  if (!chapter) {
    chapterDetailsElement.innerHTML = `
      <p class="text-sm leading-7 text-slate-600">
        No chapter is assigned to this chapter head yet.
      </p>
    `;
    return;
  }

  chapterDetailsElement.innerHTML = `
    <div class="space-y-3">
      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">${escapeHtml(chapter.location)}</p>
      <h2 class="text-2xl font-bold text-slate-900">${escapeHtml(chapter.name)}</h2>
      <p class="text-sm leading-7 text-slate-600">${escapeHtml(chapter.description || "No chapter description available yet.")}</p>
      <dl class="space-y-2 text-sm text-slate-600">
        <div>
          <dt class="font-semibold text-slate-900">Chapter Head</dt>
          <dd>${escapeHtml(chapter.chapter_head)}</dd>
        </div>
        <div>
          <dt class="font-semibold text-slate-900">Contact Email</dt>
          <dd>${escapeHtml(chapter.contact_email)}</dd>
        </div>
      </dl>
    </div>
  `;
}

function renderChapterUpdates(updates) {
  if (!updatesElement) {
    return;
  }

  if (!updates.length) {
    renderCollectionState(updatesElement, "No chapter updates yet", "Updates for this chapter will appear here.");
    return;
  }

  updatesElement.innerHTML = `
    <div class="space-y-3">
      ${updates
        .map(
          (update) => `
            <article class="rounded-2xl border border-slate-200 p-4">
              <div class="flex items-start justify-between gap-3">
                <h3 class="font-semibold text-slate-900">${escapeHtml(update.title)}</h3>
                <span class="text-xs text-slate-500">${escapeHtml(formatDate(update.created_at))}</span>
              </div>
              <p class="mt-2 text-sm leading-6 text-slate-600">${escapeHtml(update.content)}</p>
            </article>
          `,
        )
        .join("")}
    </div>
  `;
}

async function refreshAssignedChapter() {
  if (!assignedChapterId) {
    renderAssignedChapter(null);
    return null;
  }

  const { data, error } = await getSupabase()
    .from("chapters")
    .select("id, name, location, chapter_head, contact_email, description")
    .eq("id", assignedChapterId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  renderAssignedChapter(data);

  if (data) {
    populateChapterEditForm(data);
  }

  return data;
}

async function refreshChapterUpdates() {
  if (!assignedChapterId) {
    renderCollectionState(updatesElement, "No chapter assigned", "Updates will appear once an admin assigns a chapter to this account.");
    return;
  }

  renderCollectionState(updatesElement, "Loading chapter updates...", "Fetching updates for your chapter.");

  const { data, error } = await getSupabase()
    .from("chapter_updates")
    .select("id, title, content, created_at")
    .eq("chapter_id", assignedChapterId)
    .order("created_at", { ascending: false })
    .limit(8);

  if (error) {
    renderCollectionState(updatesElement, "Unable to load chapter updates", error.message || "Please try again.");
    return;
  }

  renderChapterUpdates(data || []);
}

async function handleChapterSave(event) {
  event.preventDefault();

  const defaultLabel = "Save Changes";
  const payload = getChapterEditPayload();
  const validationMessage = validateChapterPayload(payload);

  if (validationMessage) {
    renderStatus(chapterEditStatusElement, "error", validationMessage);
    return;
  }

  try {
    setButtonLoading(chapterSaveButton, true, "Saving...", defaultLabel);
    renderStatus(chapterEditStatusElement, "info", "Saving chapter changes...");

    const { error } = await getSupabase()
      .from("chapters")
      .update(payload)
      .eq("id", assignedChapterId);

    if (error) {
      throw error;
    }

    await refreshAssignedChapter();
    renderStatus(chapterEditStatusElement, "success", "Chapter saved successfully.");
  } catch (error) {
    renderStatus(chapterEditStatusElement, "error", error.message || "Unable to save chapter changes.");
  } finally {
    setButtonLoading(chapterSaveButton, false, "", defaultLabel);
  }
}

async function initChapterDashboard() {
  try {
    renderStatus(statusElement, "info", "Checking access...");
    const auth = await requireAuth("chapter_head");

    if (!auth) {
      return;
    }

    assignedChapterId = auth.chapterId || null;

    if (emailElement) {
      emailElement.textContent = auth.profile.email || auth.user.email || "Unknown";
    }

    if (roleElement) {
      roleElement.textContent = auth.role;
    }

    if (chapterMetaElement) {
      chapterMetaElement.textContent = assignedChapterId || "No chapter assigned";
    }

    if (!assignedChapterId) {
      renderAssignedChapter(null);
      renderCollectionState(updatesElement, "No chapter assigned", "Updates will appear once an admin assigns a chapter to this account.");
      chapterEditSection.classList.add("hidden");
      renderStatus(statusElement, "info", "You are signed in, but no chapter is assigned yet.");
      return;
    }

    chapterEditSection.classList.remove("hidden");
    await Promise.all([refreshAssignedChapter(), refreshChapterUpdates()]);
    renderStatus(statusElement, "success", "Chapter access confirmed.");
  } catch (error) {
    renderStatus(statusElement, "error", error.message || "Unable to load chapter dashboard.");
  }
}

if (chapterEditForm) {
  chapterEditForm.addEventListener("submit", handleChapterSave);
}

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    try {
      setButtonLoading(logoutButton, true, "Signing out...");
      await signOut();
      window.location.replace("/login.html");
    } catch (error) {
      renderStatus(statusElement, "error", error.message || "Unable to sign out.");
      setButtonLoading(logoutButton, false, "Logout");
    }
  });
}

initChapterDashboard();
