export function initSiteShell(activePage) {
  highlightActiveLink(activePage);
  initMobileMenu();
  setCurrentYear();
}

export function setCurrentYear() {
  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
}

export function initMobileMenu() {
  const toggleButton = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");

  if (!toggleButton || !menu) {
    return;
  }

  toggleButton.addEventListener("click", () => {
    const isOpen = toggleButton.getAttribute("aria-expanded") === "true";
    toggleButton.setAttribute("aria-expanded", String(!isOpen));
    menu.classList.toggle("hidden", isOpen);
  });
}

export function highlightActiveLink(activePage) {
  document.querySelectorAll("[data-nav-link]").forEach((link) => {
    const isCurrent = link.dataset.navLink === activePage;

    link.classList.toggle("text-blue-700", isCurrent);
    link.classList.toggle("font-semibold", isCurrent);
    link.classList.toggle("text-slate-600", !isCurrent);
  });
}

export function renderStatus(element, type, message) {
  if (!element) {
    return;
  }

  element.className = `status-box ${
    type === "error"
      ? "status-error"
      : type === "success"
        ? "status-success"
        : "status-info"
  }`;
  element.textContent = message;
  element.classList.toggle("hidden", !message);
}

export function setButtonLoading(button, isLoading, loadingText, defaultText) {
  if (!button) {
    return;
  }

  if (defaultText) {
    button.dataset.defaultText = defaultText;
  } else if (!button.dataset.defaultText) {
    button.dataset.defaultText = button.textContent || "";
  }

  button.disabled = isLoading;
  button.textContent = isLoading ? loadingText : button.dataset.defaultText;
  button.classList.toggle("opacity-70", isLoading);
  button.classList.toggle("cursor-not-allowed", isLoading);
}

export function formatDate(dateValue) {
  if (!dateValue) {
    return "";
  }

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateValue));
}

export function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderCollectionState(element, title, message) {
  if (!element) {
    return;
  }

  element.innerHTML = `
    <article class="surface-card text-center">
      <h2 class="text-lg font-bold text-slate-900">${escapeHtml(title)}</h2>
      <p class="mt-3 text-sm leading-7 text-slate-600">${escapeHtml(message)}</p>
    </article>
  `;
}

export function truncateText(value, maxLength = 120) {
  const text = String(value || "").trim();

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 1)}...`;
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}
