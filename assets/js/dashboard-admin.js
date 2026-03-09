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
  truncateText,
} from "./ui.js";

initSiteShell("");

const statusElement = document.querySelector("[data-admin-status]");
const emailElement = document.querySelector("[data-admin-email]");
const roleElement = document.querySelector("[data-admin-role]");
const logoutButton = document.querySelector("[data-logout-button]");

const programForm = document.querySelector("[data-program-form]");
const programStatusElement = document.querySelector("[data-program-status]");
const programSubmitButton = document.querySelector("[data-program-submit]");
const programCancelButton = document.querySelector("[data-program-cancel]");
const programFormTitle = document.querySelector("[data-program-form-title]");
const programImageNote = document.querySelector("[data-program-image-note]");
const programsPanel = document.querySelector("[data-admin-programs]");

const chapterForm = document.querySelector("[data-chapter-form]");
const chapterStatusElement = document.querySelector("[data-chapter-status]");
const chapterSubmitButton = document.querySelector("[data-chapter-submit]");
const chapterCancelButton = document.querySelector("[data-chapter-cancel]");
const chapterFormTitle = document.querySelector("[data-chapter-form-title]");
const chaptersPanel = document.querySelector("[data-admin-chapters]");

const userForm = document.querySelector("[data-user-form]");
const userStatusElement = document.querySelector("[data-user-status]");
const userSubmitButton = document.querySelector("[data-user-submit]");
const userCancelButton = document.querySelector("[data-user-cancel]");
const userFormTitle = document.querySelector("[data-user-form-title]");
const userHintElement = document.querySelector("[data-user-hint]");
const userRoleSelect = document.querySelector("[data-user-role]");
const userChapterSelect = document.querySelector("[data-user-chapter]");
const usersPanel = document.querySelector("[data-admin-users]");

const chapterUpdateForm = document.querySelector("[data-chapter-update-form]");
const chapterUpdateStatusElement = document.querySelector("[data-chapter-update-status]");
const chapterUpdateSubmitButton = document.querySelector("[data-chapter-update-submit]");
const chapterUpdateCancelButton = document.querySelector("[data-chapter-update-cancel]");
const chapterUpdateFormTitle = document.querySelector("[data-chapter-update-form-title]");
const chapterUpdateChapterSelect = document.querySelector("[data-chapter-update-chapter]");
const chapterUpdatesPanel = document.querySelector("[data-admin-chapter-updates]");

const volunteersPanel = document.querySelector("[data-admin-volunteers]");
const membersPanel = document.querySelector("[data-admin-members]");

let programEditId = null;
let programCurrentImageUrl = null;
let chapterEditId = null;
let userEditId = null;
let userSelectedChapterId = "";
let chapterUpdateEditId = null;
let chapterUpdateSelectedChapterId = "";
let cachedChapters = [];

function getSupabase() {
  return getSupabaseClient();
}

function resetProgramForm(options = {}) {
  if (!programForm) {
    return;
  }

  const { clearStatus = true } = options;

  programEditId = null;
  programCurrentImageUrl = null;
  programForm.reset();
  programFormTitle.textContent = "Create";
  programSubmitButton.textContent = "Save Program";
  programCancelButton.classList.add("hidden");
  if (programImageNote) {
    programImageNote.textContent = "Optional.";
  }

  if (clearStatus) {
    renderStatus(programStatusElement, "info", "");
  }
}

function resetChapterForm(options = {}) {
  if (!chapterForm) {
    return;
  }

  const { clearStatus = true } = options;

  chapterEditId = null;
  chapterForm.reset();
  chapterFormTitle.textContent = "Create";
  chapterSubmitButton.textContent = "Save Chapter";
  chapterCancelButton.classList.add("hidden");

  if (clearStatus) {
    renderStatus(chapterStatusElement, "info", "");
  }
}

function resetUserForm(options = {}) {
  if (!userForm) {
    return;
  }

  const { clearStatus = true } = options;

  userEditId = null;
  userForm.reset();
  userFormTitle.textContent = "Select a User";
  userSubmitButton.textContent = "Save User Changes";
  userSubmitButton.disabled = true;
  userCancelButton.classList.add("hidden");
  userSelectedChapterId = "";
  userRoleSelect.value = "chapter_head";
  userChapterSelect.value = "";
  userHintElement.textContent = "Choose a user from the list to edit role and chapter assignment.";

  if (clearStatus) {
    renderStatus(userStatusElement, "info", "");
  }
}

function resetChapterUpdateForm(options = {}) {
  if (!chapterUpdateForm) {
    return;
  }

  const { clearStatus = true } = options;

  chapterUpdateEditId = null;
  chapterUpdateSelectedChapterId = "";
  chapterUpdateForm.reset();
  chapterUpdateFormTitle.textContent = "Create";
  chapterUpdateSubmitButton.textContent = "Save Chapter Update";
  chapterUpdateCancelButton.classList.add("hidden");
  populateChapterUpdateOptions("");

  if (clearStatus) {
    renderStatus(chapterUpdateStatusElement, "info", "");
  }
}

function setUserHint() {
  if (!userHintElement) {
    return;
  }

  userHintElement.textContent =
    userRoleSelect.value === "chapter_head"
      ? "Chapter assignment is recommended for chapter heads, but it can remain blank."
      : "Admins can keep chapter assignment blank.";
}

function populateChapterOptions(selectedChapterId = "") {
  if (!userChapterSelect) {
    return;
  }

  userChapterSelect.innerHTML = `
    <option value="">No chapter assigned</option>
    ${cachedChapters
      .map(
        (chapter) => `
          <option value="${escapeHtml(chapter.id)}"${selectedChapterId === chapter.id ? " selected" : ""}>
            ${escapeHtml(chapter.name)} (${escapeHtml(chapter.location)})
          </option>
        `,
      )
      .join("")}
  `;
}

function populateChapterUpdateOptions(selectedChapterId = "") {
  if (!chapterUpdateChapterSelect) {
    return;
  }

  chapterUpdateChapterSelect.innerHTML = `
    <option value="">Select a chapter</option>
    ${cachedChapters
      .map(
        (chapter) => `
          <option value="${escapeHtml(chapter.id)}"${selectedChapterId === chapter.id ? " selected" : ""}>
            ${escapeHtml(chapter.name)} (${escapeHtml(chapter.location)})
          </option>
        `,
      )
      .join("")}
  `;
}

function getProgramPayload() {
  const formData = new FormData(programForm);

  return {
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
  };
}

function getProgramImageFile() {
  const fileInput = programForm?.elements?.image_file;
  return fileInput?.files?.[0] || null;
}

function getChapterPayload() {
  const formData = new FormData(chapterForm);

  return {
    name: String(formData.get("name") || "").trim(),
    location: String(formData.get("location") || "").trim(),
    chapter_head: String(formData.get("chapter_head") || "").trim(),
    contact_email: String(formData.get("contact_email") || "").trim(),
    description: String(formData.get("description") || "").trim() || null,
  };
}

function getUserPayload() {
  const formData = new FormData(userForm);

  return {
    role: String(formData.get("role") || "").trim(),
    chapter_id: String(formData.get("chapter_id") || "").trim() || null,
  };
}

function getChapterUpdatePayload() {
  const formData = new FormData(chapterUpdateForm);

  return {
    chapter_id: String(formData.get("chapter_id") || "").trim(),
    title: String(formData.get("title") || "").trim(),
    content: String(formData.get("content") || "").trim(),
  };
}

function validateProgramPayload(payload) {
  if (!payload.title || !payload.description) {
    return "Title and description are required.";
  }

  return "";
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

function validateUserPayload(payload) {
  if (payload.role !== "admin" && payload.role !== "chapter_head") {
    return "Role must be admin or chapter_head.";
  }

  return "";
}

function validateChapterUpdatePayload(payload) {
  if (!payload.chapter_id || !payload.title || !payload.content) {
    return "Chapter, title, and content are required.";
  }

  return "";
}

function fillProgramForm(program) {
  programEditId = program.id;
  programCurrentImageUrl = program.image_url || null;
  programForm.elements.title.value = program.title || "";
  programForm.elements.description.value = program.description || "";
  programFormTitle.textContent = "Edit";
  programSubmitButton.textContent = "Update Program";
  programCancelButton.classList.remove("hidden");
  if (programImageNote) {
    programImageNote.textContent = programCurrentImageUrl
      ? "Current image will stay unless you upload a new one."
      : "Optional.";
  }
  renderStatus(programStatusElement, "info", `Editing "${program.title}".`);
}

function buildProgramImagePath(file) {
  const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "jpg";
  const safeName = file.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "program-image";

  return `programs/${Date.now()}-${crypto.randomUUID()}-${safeName}.${extension}`;
}

async function uploadProgramImage(file) {
  const path = buildProgramImagePath(file);
  const storage = getSupabase().storage.from("program-images");

  const { error: uploadError } = await storage.upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = storage.getPublicUrl(path);
  return data?.publicUrl || null;
}

function fillChapterForm(chapter) {
  chapterEditId = chapter.id;
  chapterForm.elements.name.value = chapter.name || "";
  chapterForm.elements.location.value = chapter.location || "";
  chapterForm.elements.chapter_head.value = chapter.chapter_head || "";
  chapterForm.elements.contact_email.value = chapter.contact_email || "";
  chapterForm.elements.description.value = chapter.description || "";
  chapterFormTitle.textContent = "Edit";
  chapterSubmitButton.textContent = "Update Chapter";
  chapterCancelButton.classList.remove("hidden");
  renderStatus(chapterStatusElement, "info", `Editing "${chapter.name}".`);
}

function fillUserForm(user) {
  userEditId = user.id;
  userSelectedChapterId = user.chapter_id || "";
  userRoleSelect.value = user.role || "chapter_head";
  populateChapterOptions(userSelectedChapterId);
  userFormTitle.textContent = "Edit User";
  userSubmitButton.textContent = "Save User Changes";
  userSubmitButton.disabled = false;
  userCancelButton.classList.remove("hidden");
  setUserHint();
  renderStatus(userStatusElement, "info", `Editing "${user.email}".`);
}

function fillChapterUpdateForm(chapterUpdate) {
  chapterUpdateEditId = chapterUpdate.id;
  chapterUpdateSelectedChapterId = chapterUpdate.chapter_id || "";
  populateChapterUpdateOptions(chapterUpdateSelectedChapterId);
  chapterUpdateForm.elements.title.value = chapterUpdate.title || "";
  chapterUpdateForm.elements.content.value = chapterUpdate.content || "";
  chapterUpdateFormTitle.textContent = "Edit";
  chapterUpdateSubmitButton.textContent = "Update Chapter Update";
  chapterUpdateCancelButton.classList.remove("hidden");
  renderStatus(chapterUpdateStatusElement, "info", `Editing "${chapterUpdate.title}".`);
}

function renderPrograms(programs) {
  if (!programs.length) {
    renderCollectionState(programsPanel, "No programs yet", "Create your first program above.");
    return;
  }

  programsPanel.innerHTML = `
    <div class="space-y-3">
      ${programs
        .map(
          (program) => `
            <article class="rounded-2xl border border-slate-200 p-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 class="font-semibold text-slate-900">${escapeHtml(program.title)}</h3>
                  <p class="mt-1 text-xs text-slate-500">${escapeHtml(formatDate(program.created_at))}</p>
                </div>
                <div class="flex gap-2">
                  <button type="button" class="btn-secondary !px-4 !py-2" data-program-edit="${escapeHtml(program.id)}">Edit</button>
                  <button type="button" class="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50" data-program-delete="${escapeHtml(program.id)}">Delete</button>
                </div>
              </div>
              <p class="mt-3 text-sm leading-6 text-slate-600">${escapeHtml(truncateText(program.description, 160) || "No description available yet.")}</p>
            </article>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderChapters(chapters) {
  if (!chapters.length) {
    renderCollectionState(chaptersPanel, "No chapters yet", "Create your first chapter above.");
    return;
  }

  chaptersPanel.innerHTML = `
    <div class="space-y-3">
      ${chapters
        .map(
          (chapter) => `
            <article class="rounded-2xl border border-slate-200 p-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 class="font-semibold text-slate-900">${escapeHtml(chapter.name)}</h3>
                  <p class="mt-1 text-xs text-slate-500">${escapeHtml(chapter.location)}</p>
                </div>
                <div class="flex gap-2">
                  <button type="button" class="btn-secondary !px-4 !py-2" data-chapter-edit="${escapeHtml(chapter.id)}">Edit</button>
                  <button type="button" class="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50" data-chapter-delete="${escapeHtml(chapter.id)}">Delete</button>
                </div>
              </div>
              <p class="mt-3 text-sm text-slate-600">Head: ${escapeHtml(chapter.chapter_head)}</p>
              <p class="mt-1 text-sm text-slate-600">${escapeHtml(chapter.contact_email)}</p>
              <p class="mt-3 text-sm leading-6 text-slate-600">${escapeHtml(truncateText(chapter.description, 150) || "No description available yet.")}</p>
            </article>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderUsers(users) {
  if (!users.length) {
    renderCollectionState(usersPanel, "No users found", "Create auth users in Supabase Auth, then assign roles and chapters here.");
    return;
  }

  usersPanel.innerHTML = `
    <div class="overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="border-b border-slate-200 text-slate-500">
          <tr>
            <th class="py-3 pr-4 font-semibold">Email</th>
            <th class="py-3 pr-4 font-semibold">Role</th>
            <th class="py-3 pr-4 font-semibold">Chapter</th>
            <th class="py-3 font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          ${users
            .map(
              (user) => `
                <tr class="border-b border-slate-100 align-top">
                  <td class="py-3 pr-4 text-slate-900">${escapeHtml(user.email)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(user.role)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(user.chapters?.name || "Unassigned")}</td>
                  <td class="py-3">
                    <button type="button" class="btn-secondary !px-4 !py-2" data-user-edit="${escapeHtml(user.id)}">Edit</button>
                  </td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderChapterUpdates(chapterUpdates) {
  if (!chapterUpdates.length) {
    renderCollectionState(chapterUpdatesPanel, "No chapter updates yet", "Create your first chapter update above.");
    return;
  }

  chapterUpdatesPanel.innerHTML = `
    <div class="space-y-3">
      ${chapterUpdates
        .map(
          (chapterUpdate) => `
            <article class="rounded-2xl border border-slate-200 p-4">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 class="font-semibold text-slate-900">${escapeHtml(chapterUpdate.title)}</h3>
                  <p class="mt-1 text-xs text-slate-500">
                    ${escapeHtml(chapterUpdate.chapters?.name || "Unknown chapter")} - ${escapeHtml(formatDate(chapterUpdate.created_at))}
                  </p>
                </div>
                <div class="flex gap-2">
                  <button type="button" class="btn-secondary !px-4 !py-2" data-chapter-update-edit="${escapeHtml(chapterUpdate.id)}">Edit</button>
                  <button type="button" class="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50" data-chapter-update-delete="${escapeHtml(chapterUpdate.id)}">Delete</button>
                </div>
              </div>
              <p class="mt-3 text-sm leading-6 text-slate-600">${escapeHtml(truncateText(chapterUpdate.content, 180))}</p>
            </article>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderVolunteers(volunteers) {
  if (!volunteers.length) {
    renderCollectionState(volunteersPanel, "No volunteer submissions yet", "Submit the public volunteer form to generate demo data.");
    return;
  }

  volunteersPanel.innerHTML = `
    <div class="overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="border-b border-slate-200 text-slate-500">
          <tr>
            <th class="py-3 pr-4 font-semibold">Name</th>
            <th class="py-3 pr-4 font-semibold">Email</th>
            <th class="py-3 pr-4 font-semibold">Phone</th>
            <th class="py-3 pr-4 font-semibold">Chapter</th>
            <th class="py-3 font-semibold">Submitted</th>
          </tr>
        </thead>
        <tbody>
          ${volunteers
            .map(
              (volunteer) => `
                <tr class="border-b border-slate-100 align-top">
                  <td class="py-3 pr-4 text-slate-900">${escapeHtml(volunteer.full_name)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(volunteer.email)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(volunteer.phone)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(volunteer.chapter_interest)}</td>
                  <td class="py-3 text-slate-600">${escapeHtml(formatDate(volunteer.created_at))}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderMembers(members) {
  if (!members.length) {
    renderCollectionState(membersPanel, "No membership submissions yet", "Submit the public membership form to generate demo data.");
    return;
  }

  membersPanel.innerHTML = `
    <div class="overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="border-b border-slate-200 text-slate-500">
          <tr>
            <th class="py-3 pr-4 font-semibold">Name</th>
            <th class="py-3 pr-4 font-semibold">Email</th>
            <th class="py-3 pr-4 font-semibold">Preferred Chapter</th>
            <th class="py-3 font-semibold">Submitted</th>
          </tr>
        </thead>
        <tbody>
          ${members
            .map(
              (member) => `
                <tr class="border-b border-slate-100 align-top">
                  <td class="py-3 pr-4 text-slate-900">${escapeHtml(member.full_name)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(member.email)}</td>
                  <td class="py-3 pr-4 text-slate-600">${escapeHtml(member.preferred_chapter)}</td>
                  <td class="py-3 text-slate-600">${escapeHtml(formatDate(member.created_at))}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

async function refreshPrograms() {
  renderCollectionState(programsPanel, "Loading programs...", "Fetching program records from Supabase.");

  const { data, error } = await getSupabase()
    .from("programs")
    .select("id, title, description, image_url, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    renderCollectionState(programsPanel, "Unable to load programs", error.message || "Please try again.");
    return;
  }

  renderPrograms(data || []);
}

async function refreshChapters() {
  renderCollectionState(chaptersPanel, "Loading chapters...", "Fetching chapter records from Supabase.");

  const { data, error } = await getSupabase()
    .from("chapters")
    .select("id, name, location, chapter_head, contact_email, description, created_at")
    .order("name", { ascending: true });

  if (error) {
    renderCollectionState(chaptersPanel, "Unable to load chapters", error.message || "Please try again.");
    return;
  }

  cachedChapters = data || [];
  renderChapters(cachedChapters);
  populateChapterOptions(userEditId ? userSelectedChapterId : "");
  populateChapterUpdateOptions(chapterUpdateEditId ? chapterUpdateSelectedChapterId : "");
}

async function refreshUsers() {
  renderCollectionState(usersPanel, "Loading users...", "Fetching public.users profiles from Supabase.");

  const { data, error } = await getSupabase()
    .from("users")
    .select("id, email, role, chapter_id, chapters(name)")
    .order("email", { ascending: true });

  if (error) {
    renderCollectionState(usersPanel, "Unable to load users", error.message || "Please try again.");
    return;
  }

  renderUsers(data || []);
}

async function refreshChapterUpdates() {
  renderCollectionState(chapterUpdatesPanel, "Loading chapter updates...", "Fetching chapter update records from Supabase.");

  const { data, error } = await getSupabase()
    .from("chapter_updates")
    .select("id, chapter_id, title, content, created_at, chapters(name)")
    .order("created_at", { ascending: false });

  if (error) {
    renderCollectionState(chapterUpdatesPanel, "Unable to load chapter updates", error.message || "Please try again.");
    return;
  }

  renderChapterUpdates(data || []);
}

async function refreshSubmissions() {
  renderCollectionState(volunteersPanel, "Loading volunteer submissions...", "Fetching volunteer entries from Supabase.");
  renderCollectionState(membersPanel, "Loading membership submissions...", "Fetching member entries from Supabase.");

  const [{ data: volunteers, error: volunteersError }, { data: members, error: membersError }] = await Promise.all([
    getSupabase().from("volunteers").select("id, full_name, email, phone, chapter_interest, created_at").order("created_at", { ascending: false }).limit(10),
    getSupabase().from("members").select("id, full_name, email, preferred_chapter, created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  if (volunteersError) {
    renderCollectionState(volunteersPanel, "Unable to load volunteers", volunteersError.message || "Please try again.");
  } else {
    renderVolunteers(volunteers || []);
  }

  if (membersError) {
    renderCollectionState(membersPanel, "Unable to load members", membersError.message || "Please try again.");
  } else {
    renderMembers(members || []);
  }
}

async function refreshAdminPanels() {
  await Promise.all([refreshPrograms(), refreshChapters(), refreshUsers(), refreshChapterUpdates(), refreshSubmissions()]);
}

async function handleProgramSubmit(event) {
  event.preventDefault();

  const isEditMode = Boolean(programEditId);
  const defaultLabel = isEditMode ? "Update Program" : "Save Program";
  const successMessage = isEditMode ? "Program saved successfully." : "Program created successfully.";
  const payload = getProgramPayload();
  const imageFile = getProgramImageFile();
  const validationMessage = validateProgramPayload(payload);

  if (validationMessage) {
    renderStatus(programStatusElement, "error", validationMessage);
    return;
  }

  try {
    setButtonLoading(programSubmitButton, true, isEditMode ? "Updating..." : "Saving...", defaultLabel);
    renderStatus(programStatusElement, "info", isEditMode ? "Updating program..." : "Creating program...");

    payload.image_url = programCurrentImageUrl;

    if (imageFile) {
      payload.image_url = await uploadProgramImage(imageFile);
    }

    const query = isEditMode
      ? getSupabase().from("programs").update(payload).eq("id", programEditId)
      : getSupabase().from("programs").insert(payload);

    const { error } = await query;

    if (error) {
      throw error;
    }

    await refreshPrograms();
    resetProgramForm({ clearStatus: false });
    renderStatus(programStatusElement, "success", successMessage);
  } catch (error) {
    renderStatus(programStatusElement, "error", error.message || "Unable to save the program.");
  } finally {
    setButtonLoading(programSubmitButton, false, "", defaultLabel);
  }
}

async function handleChapterSubmit(event) {
  event.preventDefault();

  const isEditMode = Boolean(chapterEditId);
  const defaultLabel = isEditMode ? "Update Chapter" : "Save Chapter";
  const successMessage = isEditMode ? "Chapter saved successfully." : "Chapter created successfully.";
  const payload = getChapterPayload();
  const validationMessage = validateChapterPayload(payload);

  if (validationMessage) {
    renderStatus(chapterStatusElement, "error", validationMessage);
    return;
  }

  try {
    setButtonLoading(chapterSubmitButton, true, isEditMode ? "Updating..." : "Saving...", defaultLabel);
    renderStatus(chapterStatusElement, "info", isEditMode ? "Updating chapter..." : "Creating chapter...");

    const query = isEditMode
      ? getSupabase().from("chapters").update(payload).eq("id", chapterEditId)
      : getSupabase().from("chapters").insert(payload);

    const { error } = await query;

    if (error) {
      throw error;
    }

    await refreshChapters();
    await refreshUsers();
    await refreshChapterUpdates();
    resetChapterForm({ clearStatus: false });
    renderStatus(chapterStatusElement, "success", successMessage);
  } catch (error) {
    renderStatus(chapterStatusElement, "error", error.message || "Unable to save the chapter.");
  } finally {
    setButtonLoading(chapterSubmitButton, false, "", defaultLabel);
  }
}

async function handleUserSubmit(event) {
  event.preventDefault();

  const defaultLabel = "Save User Changes";
  const payload = getUserPayload();
  const validationMessage = validateUserPayload(payload);

  if (validationMessage) {
    renderStatus(userStatusElement, "error", validationMessage);
    return;
  }

  if (!userEditId) {
    renderStatus(userStatusElement, "error", "Select a user first.");
    return;
  }

  try {
    setButtonLoading(userSubmitButton, true, "Updating...", defaultLabel);
    renderStatus(userStatusElement, "info", "Updating user profile...");

    const { error } = await getSupabase()
      .from("users")
      .update(payload)
      .eq("id", userEditId);

    if (error) {
      throw error;
    }

    await refreshUsers();
    resetUserForm({ clearStatus: false });
    renderStatus(userStatusElement, "success", "User changes saved successfully.");
  } catch (error) {
    renderStatus(userStatusElement, "error", error.message || "Unable to update the user profile.");
  } finally {
    setButtonLoading(userSubmitButton, false, "", defaultLabel);
  }
}

async function handleChapterUpdateSubmit(event) {
  event.preventDefault();

  const isEditMode = Boolean(chapterUpdateEditId);
  const defaultLabel = isEditMode ? "Update Chapter Update" : "Save Chapter Update";
  const successMessage = isEditMode ? "Chapter update saved successfully." : "Chapter update created successfully.";
  const payload = getChapterUpdatePayload();
  const validationMessage = validateChapterUpdatePayload(payload);

  if (validationMessage) {
    renderStatus(chapterUpdateStatusElement, "error", validationMessage);
    return;
  }

  try {
    setButtonLoading(chapterUpdateSubmitButton, true, isEditMode ? "Updating..." : "Saving...", defaultLabel);
    renderStatus(chapterUpdateStatusElement, "info", isEditMode ? "Updating chapter update..." : "Creating chapter update...");

    const query = isEditMode
      ? getSupabase().from("chapter_updates").update(payload).eq("id", chapterUpdateEditId)
      : getSupabase().from("chapter_updates").insert(payload);

    const { error } = await query;

    if (error) {
      throw error;
    }

    await refreshChapterUpdates();
    resetChapterUpdateForm({ clearStatus: false });
    renderStatus(chapterUpdateStatusElement, "success", successMessage);
  } catch (error) {
    renderStatus(chapterUpdateStatusElement, "error", error.message || "Unable to save the chapter update.");
  } finally {
    setButtonLoading(chapterUpdateSubmitButton, false, "", defaultLabel);
  }
}

async function handleProgramActions(event) {
  const editButton = event.target.closest("[data-program-edit]");
  const deleteButton = event.target.closest("[data-program-delete]");

  if (editButton) {
    const programId = editButton.dataset.programEdit;
    const { data, error } = await getSupabase()
      .from("programs")
      .select("id, title, description, image_url")
      .eq("id", programId)
      .maybeSingle();

    if (error) {
      renderStatus(programStatusElement, "error", error.message || "Unable to load the selected program.");
      return;
    }

    if (data) {
      fillProgramForm(data);
    }

    return;
  }

  if (deleteButton) {
    const programId = deleteButton.dataset.programDelete;

    if (!window.confirm("Delete this program?")) {
      return;
    }

    try {
      renderStatus(programStatusElement, "info", "Deleting program...");
      const { error } = await getSupabase().from("programs").delete().eq("id", programId);

      if (error) {
        throw error;
      }

      await refreshPrograms();

      if (programEditId === programId) {
        resetProgramForm({ clearStatus: false });
      }

      renderStatus(programStatusElement, "success", "Program deleted successfully.");
    } catch (error) {
      renderStatus(programStatusElement, "error", error.message || "Unable to delete the program.");
    }
  }
}

async function handleChapterActions(event) {
  const editButton = event.target.closest("[data-chapter-edit]");
  const deleteButton = event.target.closest("[data-chapter-delete]");

  if (editButton) {
    const chapterId = editButton.dataset.chapterEdit;
    const { data, error } = await getSupabase()
      .from("chapters")
      .select("id, name, location, chapter_head, contact_email, description")
      .eq("id", chapterId)
      .maybeSingle();

    if (error) {
      renderStatus(chapterStatusElement, "error", error.message || "Unable to load the selected chapter.");
      return;
    }

    if (data) {
      fillChapterForm(data);
    }

    return;
  }

  if (deleteButton) {
    const chapterId = deleteButton.dataset.chapterDelete;

    if (!window.confirm("Delete this chapter?")) {
      return;
    }

    try {
      renderStatus(chapterStatusElement, "info", "Deleting chapter...");
      const { error } = await getSupabase().from("chapters").delete().eq("id", chapterId);

      if (error) {
        throw error;
      }

      await refreshChapters();
      await refreshUsers();
      await refreshChapterUpdates();

      if (chapterEditId === chapterId) {
        resetChapterForm({ clearStatus: false });
      }

      renderStatus(chapterStatusElement, "success", "Chapter deleted successfully.");
    } catch (error) {
      renderStatus(chapterStatusElement, "error", error.message || "Unable to delete the chapter.");
    }
  }
}

async function handleChapterUpdateActions(event) {
  const editButton = event.target.closest("[data-chapter-update-edit]");
  const deleteButton = event.target.closest("[data-chapter-update-delete]");

  if (editButton) {
    const chapterUpdateId = editButton.dataset.chapterUpdateEdit;
    const { data, error } = await getSupabase()
      .from("chapter_updates")
      .select("id, chapter_id, title, content")
      .eq("id", chapterUpdateId)
      .maybeSingle();

    if (error) {
      renderStatus(chapterUpdateStatusElement, "error", error.message || "Unable to load the selected chapter update.");
      return;
    }

    if (data) {
      fillChapterUpdateForm(data);
    }

    return;
  }

  if (deleteButton) {
    const chapterUpdateId = deleteButton.dataset.chapterUpdateDelete;

    if (!window.confirm("Delete this chapter update?")) {
      return;
    }

    try {
      renderStatus(chapterUpdateStatusElement, "info", "Deleting chapter update...");
      const { error } = await getSupabase().from("chapter_updates").delete().eq("id", chapterUpdateId);

      if (error) {
        throw error;
      }

      await refreshChapterUpdates();

      if (chapterUpdateEditId === chapterUpdateId) {
        resetChapterUpdateForm({ clearStatus: false });
      }

      renderStatus(chapterUpdateStatusElement, "success", "Chapter update deleted successfully.");
    } catch (error) {
      renderStatus(chapterUpdateStatusElement, "error", error.message || "Unable to delete the chapter update.");
    }
  }
}

async function handleUserActions(event) {
  const editButton = event.target.closest("[data-user-edit]");

  if (!editButton) {
    return;
  }

  const userId = editButton.dataset.userEdit;
  const { data, error } = await getSupabase()
    .from("users")
    .select("id, email, role, chapter_id")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    renderStatus(userStatusElement, "error", error.message || "Unable to load the selected user.");
    return;
  }

  if (data) {
    fillUserForm(data);
  }
}

async function initAdminDashboard() {
  try {
    renderStatus(statusElement, "info", "Checking access...");
    const auth = await requireAuth("admin");

    if (!auth) {
      return;
    }

    if (emailElement) {
      emailElement.textContent = auth.profile.email || auth.user.email || "Unknown";
    }

    if (roleElement) {
      roleElement.textContent = auth.role;
    }

    resetProgramForm();
    resetChapterForm();
    resetUserForm();
    resetChapterUpdateForm();
    await refreshAdminPanels();
    renderStatus(statusElement, "success", "Admin access confirmed.");
  } catch (error) {
    renderStatus(statusElement, "error", error.message || "Unable to load admin dashboard.");
  }
}

if (programForm) {
  programForm.addEventListener("submit", handleProgramSubmit);
}

if (programCancelButton) {
  programCancelButton.addEventListener("click", () => {
    resetProgramForm();
  });
}

if (programsPanel) {
  programsPanel.addEventListener("click", handleProgramActions);
}

if (chapterForm) {
  chapterForm.addEventListener("submit", handleChapterSubmit);
}

if (chapterCancelButton) {
  chapterCancelButton.addEventListener("click", () => {
    resetChapterForm();
  });
}

if (chaptersPanel) {
  chaptersPanel.addEventListener("click", handleChapterActions);
}

if (userForm) {
  userForm.addEventListener("submit", handleUserSubmit);
}

if (userCancelButton) {
  userCancelButton.addEventListener("click", () => {
    resetUserForm();
  });
}

if (userRoleSelect) {
  userRoleSelect.addEventListener("change", setUserHint);
}

if (userChapterSelect) {
  userChapterSelect.addEventListener("change", () => {
    userSelectedChapterId = userChapterSelect.value;
  });
}

if (usersPanel) {
  usersPanel.addEventListener("click", handleUserActions);
}

if (chapterUpdateForm) {
  chapterUpdateForm.addEventListener("submit", handleChapterUpdateSubmit);
}

if (chapterUpdateChapterSelect) {
  chapterUpdateChapterSelect.addEventListener("change", () => {
    chapterUpdateSelectedChapterId = chapterUpdateChapterSelect.value;
  });
}

if (chapterUpdateCancelButton) {
  chapterUpdateCancelButton.addEventListener("click", () => {
    resetChapterUpdateForm();
  });
}

if (chapterUpdatesPanel) {
  chapterUpdatesPanel.addEventListener("click", handleChapterUpdateActions);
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

initAdminDashboard();
