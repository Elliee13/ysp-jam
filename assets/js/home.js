import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";
import { initSiteShell, escapeHtml } from "./ui.js";

initSiteShell("home");

const programsCountElement = document.querySelector("[data-stat-programs]");
const chaptersCountElement = document.querySelector("[data-stat-chapters]");
const volunteersCountElement = document.querySelector("[data-stat-volunteers]");
const featuredProgramsElement = document.querySelector("[data-featured-programs]");
const featuredChaptersElement = document.querySelector("[data-featured-chapters]");

function setStat(element, value) {
  if (element) {
    element.textContent = value;
  }
}

function renderFeaturedPrograms(programs) {
  if (!featuredProgramsElement) {
    return;
  }

  if (!programs.length) {
    featuredProgramsElement.innerHTML = `
      <article class="surface-card md:col-span-2 xl:col-span-3">
        <h2 class="text-lg font-bold text-slate-900">No programs yet</h2>
      </article>
    `;
    return;
  }

  featuredProgramsElement.innerHTML = programs
    .map(
      (program) => `
        <article class="surface-card">
          <h2 class="text-xl font-bold text-slate-900">${escapeHtml(program.title)}</h2>
          <p class="mt-3 text-sm leading-7 text-slate-600">${escapeHtml(program.description || "")}</p>
        </article>
      `,
    )
    .join("");
}

function renderFeaturedChapters(chapters) {
  if (!featuredChaptersElement) {
    return;
  }

  if (!chapters.length) {
    featuredChaptersElement.innerHTML = `
      <article class="surface-card md:col-span-2 xl:col-span-3">
        <h2 class="text-lg font-bold text-slate-900">No chapters yet</h2>
      </article>
    `;
    return;
  }

  featuredChaptersElement.innerHTML = chapters
    .map(
      (chapter) => `
        <article class="surface-card">
          <h2 class="text-xl font-bold text-slate-900">${escapeHtml(chapter.name)}</h2>
          <p class="mt-1 text-sm text-slate-500">${escapeHtml(chapter.location || "")}</p>
          <p class="mt-3 text-sm leading-7 text-slate-600">${escapeHtml(chapter.description || "")}</p>
        </article>
      `,
    )
    .join("");
}

async function loadHomeContent() {
  if (!isSupabaseConfigured()) {
    setStat(programsCountElement, "--");
    setStat(chaptersCountElement, "--");
    setStat(volunteersCountElement, "--");
    return;
  }

  const supabase = getSupabaseClient();

  try {
    const [{ data: statsRows, error: statsError }, { data: programs, error: programsError }, { data: chapters, error: chaptersError }] =
      await Promise.all([
        supabase.rpc("get_public_stats"),
        supabase
          .from("programs")
          .select("id, title, description")
          .order("created_at", { ascending: false })
          .limit(3),
        supabase
          .from("chapters")
          .select("id, name, location, description")
          .order("created_at", { ascending: false })
          .limit(3),
      ]);

    if (statsError) {
      throw statsError;
    }

    if (programsError) {
      throw programsError;
    }

    if (chaptersError) {
      throw chaptersError;
    }

    const stats = Array.isArray(statsRows) ? statsRows[0] : statsRows;

    setStat(programsCountElement, String(stats?.programs_count ?? 0));
    setStat(chaptersCountElement, String(stats?.chapters_count ?? 0));
    setStat(volunteersCountElement, String(stats?.volunteers_count ?? 0));
    renderFeaturedPrograms(programs || []);
    renderFeaturedChapters(chapters || []);
  } catch (error) {
    setStat(programsCountElement, "--");
    setStat(chaptersCountElement, "--");
    setStat(volunteersCountElement, "--");
  }
}

loadHomeContent();
