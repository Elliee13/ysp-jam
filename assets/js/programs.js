import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient.js";
import {
  escapeHtml,
  formatDate,
  initSiteShell,
  renderCollectionState,
} from "./ui.js";

initSiteShell("programs");

const listElement = document.querySelector("[data-programs-list]");

function bindImageFallbacks() {
  listElement.querySelectorAll("[data-program-image]").forEach((imageElement) => {
    imageElement.addEventListener("error", () => {
      const card = imageElement.closest("[data-program-card]");
      const fallback = card?.querySelector("[data-image-fallback]");

      if (fallback) {
        fallback.classList.remove("hidden");
      }

      imageElement.remove();
    });
  });
}

function programCard(program) {
  const image = program.image_url
    ? `
        <img
          data-program-image
          src="${escapeHtml(program.image_url)}"
          alt="${escapeHtml(program.title)}"
          class="h-48 w-full rounded-2xl object-cover"
          loading="lazy"
        />
      `
    : "";

  return `
    <article class="surface-card flex h-full flex-col gap-4" data-program-card>
      <div class="relative">
        ${image}
        <div data-image-fallback class="${program.image_url ? "hidden " : ""}flex h-48 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-500">
          No image available
        </div>
      </div>
      <div class="flex flex-1 flex-col">
        <div class="flex items-start justify-between gap-3">
          <h2 class="text-xl font-bold text-slate-900">${escapeHtml(program.title)}</h2>
        </div>
        <p class="mt-1 text-sm text-slate-500">${escapeHtml(formatDate(program.created_at) || "")}</p>
        <p class="mt-3 text-sm leading-7 text-slate-600">${escapeHtml(program.description || "")}</p>
      </div>
    </article>
  `;
}

async function loadPrograms() {
  if (!isSupabaseConfigured()) {
    renderCollectionState(listElement, "Programs unavailable", "Check the site configuration.");
    return;
  }

  const supabase = getSupabaseClient();

  try {
    const { data, error } = await supabase
      .from("programs")
      .select("id, title, description, image_url, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    if (!data || !data.length) {
      renderCollectionState(listElement, "No programs yet", "");
      return;
    }

    listElement.innerHTML = data.map(programCard).join("");
    bindImageFallbacks();
  } catch (error) {
    renderCollectionState(listElement, "Unable to load programs", "");
  }
}

loadPrograms();
