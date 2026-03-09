import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";
import { escapeHtml, initSiteShell, renderCollectionState } from "./ui.js";

initSiteShell("chapters");

const listElement = document.querySelector("[data-chapters-list]");

function chapterCard(chapter) {
  return `
    <article class="surface-card">
      <div>
        <h2 class="text-xl font-bold text-slate-900">${escapeHtml(chapter.name)}</h2>
        <p class="mt-1 text-sm text-slate-500">${escapeHtml(chapter.location)}</p>
      </div>
      <dl class="mt-5 space-y-3 text-sm text-slate-600">
        <div>
          <dt class="font-semibold text-slate-900">Chapter Head</dt>
          <dd>${escapeHtml(chapter.chapter_head)}</dd>
        </div>
        <div>
          <dt class="font-semibold text-slate-900">Contact Email</dt>
          <dd><a class="text-blue-700 hover:underline" href="mailto:${escapeHtml(chapter.contact_email)}">${escapeHtml(chapter.contact_email)}</a></dd>
        </div>
      </dl>
      <p class="mt-5 text-sm leading-7 text-slate-600">${escapeHtml(chapter.description || "")}</p>
    </article>
  `;
}

async function loadChapters() {
  if (!isSupabaseConfigured()) {
    renderCollectionState(listElement, "Chapters unavailable", "Check the site configuration.");
    return;
  }

  const supabase = getSupabaseClient();

  try {
    const { data, error } = await supabase
      .from("chapters")
      .select("id, name, location, chapter_head, contact_email, description")
      .order("name", { ascending: true });

    if (error) {
      throw error;
    }

    if (!data || !data.length) {
      renderCollectionState(listElement, "No chapters yet", "");
      return;
    }

    listElement.innerHTML = data.map(chapterCard).join("");
  } catch (error) {
    renderCollectionState(listElement, "Unable to load chapters", "");
  }
}

loadChapters();
