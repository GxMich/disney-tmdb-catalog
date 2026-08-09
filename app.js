/*
  DISNEY ARCHIVE — TMDB FRONTEND
  --------------------------------
  1. Inserisci la tua TMDB API Read Access Token qui sotto.
  2. Apri index.html tramite un server locale (es. VS Code Live Server).
  3. Non usare file:// se il browser blocca le richieste.
*/

const TMDB_TOKEN = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJmNDg3NTUxOTQ3OTVkM2U2OGM2NTdkNTI2MmQ3ZDE3ZCIsIm5iZiI6MTc4NjEyMTI4OS45OTEwMDAyLCJzdWIiOiI2YTc2MGM0OWFlZWYxYmI0ODlmNjYyYTUiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.kouoA0H-Yyh3ha2c9cW27SIaZvjXoMxHA8pQQowOmUY";

const API = "https://api.themoviedb.org/3";
const IMAGE = "https://image.tmdb.org/t/p";
const LANGUAGE = "it-IT";
const LIBRARY_KEY = "disney-library-v1";
const LIBRARY_VERSION = 1;

const DISNEY_COMPANIES = {
  disney: "2",
  pixar: "3",
  animation: "6125",
  televisionAnimation: "3475",
  disneyToon: "5391"
};

const COMPANY_ALL = Object.values(DISNEY_COMPANIES).join("|");
const COMPANY_ANIMATION = [
  DISNEY_COMPANIES.animation,
  DISNEY_COMPANIES.pixar,
  DISNEY_COMPANIES.televisionAnimation,
  DISNEY_COMPANIES.disneyToon
].join("|");

const STATUS_ORDER = ["none", "watched", "watching", "want"];

const STATUS_META = {
  watched: { label: "Visto", icon: "✓", short: "Visto" },
  watching: { label: "In corso", icon: "▶", short: "In corso" },
  want: { label: "Da vedere", icon: "☆", short: "Da vedere" }
};

function statusIconMarkup(status, active = false) {
  const icon = {
    none: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    watched: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`,
    watching: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12l10-6z" fill="currentColor"/></svg>`,
    want: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 14.6 9l4.9 1-3.6 3.4.9 4.8-4.8-2.5-4.8 2.5.9-4.8L4.5 10l4.9-1L12 4.5Z" fill="currentColor"/></svg>`
  }[status] || `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

  return `<span class="status-icon${active ? " active" : ""}">${icon}</span>`;
}

const state = {
  view: "catalog",
  type: "all",
  category: "all",
  year: "all",
  sort: "popularity.desc",
  page: 1,
  maxPages: 1,
  search: "",
  libraryFilter: "all",
  debounce: null
};

const library = { items: {} };

const els = {
  grid: document.querySelector("#grid"),
  status: document.querySelector("#status"),
  pageInfo: document.querySelector("#pageInfo"),
  prev: document.querySelector("#prevPage"),
  next: document.querySelector("#nextPage"),
  pagination: document.querySelector("#pagination"),
  search: document.querySelector("#searchInput"),
  clearSearch: document.querySelector("#clearSearch"),
  year: document.querySelector("#yearFilter"),
  sort: document.querySelector("#sortFilter"),
  modal: document.querySelector("#modal"),
  modalContent: document.querySelector("#modalContent"),
  themeToggle: document.querySelector("#themeToggle"),
  viewTabs: document.querySelector("#viewTabs"),
  catalogFilters: document.querySelector("#catalogFilters"),
  libraryFilters: document.querySelector("#libraryFilters"),
  libraryBadge: document.querySelector("#libraryBadge"),
  moreFilters: document.querySelector("#moreFilters"),
  extraFilters: document.querySelector("#extraFilters"),
  filterBadge: document.querySelector("#filterBadge"),
  exportBtn: document.querySelector("#exportBtn"),
  importBtn: document.querySelector("#importBtn"),
  importFile: document.querySelector("#importFile")
};

function assertToken() {
  if (!TMDB_TOKEN || TMDB_TOKEN.includes("INSERISCI_QUI")) {
    els.status.innerHTML = `
      <strong>Configurazione richiesta.</strong>
      Inserisci il tuo TMDB Read Access Token in <code>app.js</code>.
    `;
    els.grid.innerHTML = `<div class="empty">
      <strong>TMDB non è ancora configurato.</strong><br><br>
      Apri <code>app.js</code>, inserisci il token e ricarica la pagina.
    </div>`;
    return false;
  }
  return true;
}

function itemKey(type, id) {
  return `${type}:${id}`;
}

function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed?.items && typeof parsed.items === "object") {
      library.items = parsed.items;
    }
  } catch (error) {
    console.warn("Impossibile caricare la libreria:", error);
  }
}

function saveLibrary() {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify({
    version: LIBRARY_VERSION,
    updatedAt: new Date().toISOString(),
    items: library.items
  }));
  updateLibraryStats();
}

function getEntry(type, id) {
  return library.items[itemKey(type, id)] || null;
}

function getStatus(type, id) {
  return getEntry(type, id)?.status || "none";
}

function nextStatus(current) {
  const index = STATUS_ORDER.indexOf(current);
  return STATUS_ORDER[(index + 1) % STATUS_ORDER.length];
}

function setStatus(type, id, status) {
  const key = itemKey(type, id);
  if (status === "none") {
    delete library.items[key];
  } else {
    library.items[key] = {
      status,
      updatedAt: new Date().toISOString()
    };
  }
  saveLibrary();
}

function cycleStatus(type, id) {
  const next = nextStatus(getStatus(type, id));
  setStatus(type, id, next);
  return next;
}

function libraryStats() {
  const counts = { watched: 0, watching: 0, want: 0 };
  Object.values(library.items).forEach(entry => {
    if (counts[entry.status] !== undefined) counts[entry.status]++;
  });
  return counts;
}

function updateLibraryStats() {
  const counts = libraryStats();
  const total = counts.watched + counts.watching + counts.want;

  if (els.libraryBadge) {
    els.libraryBadge.hidden = total === 0;
    els.libraryBadge.textContent = String(total);
  }
}

function updateFilterBadge() {
  const active = state.year !== "all" || state.sort !== "popularity.desc";
  if (els.filterBadge) els.filterBadge.hidden = !active;
  if (els.moreFilters) els.moreFilters.classList.toggle("has-active", active);
}

function setExtraFiltersOpen(open) {
  if (!els.extraFilters || !els.moreFilters) return;
  els.extraFilters.hidden = !open;
  els.moreFilters.setAttribute("aria-expanded", String(open));
  els.moreFilters.classList.toggle("open", open);
}

function exportLibrary() {
  const payload = {
    version: LIBRARY_VERSION,
    app: "disney-archive",
    exportedAt: new Date().toISOString(),
    items: library.items
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `disney-library-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importLibrary(data, mode = "merge") {
  if (!data?.items || typeof data.items !== "object") {
    throw new Error("File non valido: manca la sezione items.");
  }

  const cleaned = {};
  for (const [key, entry] of Object.entries(data.items)) {
    if (!/^(movie|tv):\d+$/.test(key)) continue;
    if (!entry?.status || !STATUS_META[entry.status]) continue;
    cleaned[key] = {
      status: entry.status,
      updatedAt: entry.updatedAt || new Date().toISOString()
    };
  }

  if (mode === "replace") {
    library.items = cleaned;
  } else {
    for (const [key, entry] of Object.entries(cleaned)) {
      const existing = library.items[key];
      if (!existing || new Date(entry.updatedAt) >= new Date(existing.updatedAt || 0)) {
        library.items[key] = entry;
      }
    }
  }

  saveLibrary();
}

async function tmdb(path, params = {}) {
  const url = new URL(API + path);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      accept: "application/json"
    }
  });

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body.status_message || "";
    } catch {}
    throw new Error(`TMDB ${response.status}${detail ? ` — ${detail}` : ""}`);
  }

  return response.json();
}

function poster(path, size = "w500") {
  return path ? `${IMAGE}/${size}${path}` : "";
}

function backdrop(path, size = "w1280") {
  return path ? `${IMAGE}/${size}${path}` : "";
}

function releaseDate(item) {
  return item.release_date || item.first_air_date || "";
}

function yearOf(item) {
  const date = releaseDate(item);
  return date ? date.slice(0, 4) : "—";
}

function mediaLabel(item) {
  return item.media_type === "tv" ? "Serie" : "Film";
}

function score(item) {
  return Number(item.vote_average || 0).toFixed(1);
}

function isAnimation(item) {
  return (item.genre_ids || []).includes(16);
}

function skeletons() {
  els.grid.innerHTML = Array.from({ length: 12 }, () => `<div class="skeleton"></div>`).join("");
}

function buildDiscoverParams(mediaType) {
  const params = {
    language: LANGUAGE,
    page: state.page,
    sort_by: state.sort,
    include_adult: false,
    include_video: true,
    with_companies: state.category === "pixar"
      ? DISNEY_COMPANIES.pixar
      : state.category === "animation"
        ? COMPANY_ANIMATION
        : COMPANY_ALL
  };

  if (state.year !== "all") {
    params[mediaType === "movie" ? "primary_release_year" : "first_air_date_year"] = state.year;
  }

  if (state.category === "animation") {
    params.with_genres = "16";
  }

  if (state.category === "live") {
    params.without_genres = "16";
  }

  return params;
}

async function discover(mediaType) {
  return tmdb(`/discover/${mediaType}`, buildDiscoverParams(mediaType));
}

async function searchMulti(query, page = 1) {
  return tmdb("/search/multi", {
    query,
    page,
    language: LANGUAGE,
    include_adult: false
  });
}

async function disneySearch(query) {
  const data = await searchMulti(query, state.page);
  const raw = (data.results || []).filter(x => x.media_type === "movie" || x.media_type === "tv");

  const enriched = await Promise.all(
    raw.slice(0, 12).map(async item => {
      try {
        const detail = await tmdb(`/${item.media_type}/${item.id}`, {
          language: LANGUAGE
        });

        const companies = detail.production_companies || [];
        const ids = companies.map(c => String(c.id));

        const disneyMatch =
          ids.some(id => Object.values(DISNEY_COMPANIES).includes(id)) ||
          /disney|pixar/i.test(`${detail.title || ""} ${detail.name || ""}`);

        if (!disneyMatch) return null;

        return {
          ...item,
          ...detail,
          media_type: item.media_type,
          genre_ids: detail.genres?.map(g => g.id) || item.genre_ids || []
        };
      } catch {
        return null;
      }
    })
  );

  return {
    page: data.page,
    total_pages: Math.min(data.total_pages || 1, 20),
    total_results: data.total_results || enriched.filter(Boolean).length,
    results: enriched.filter(Boolean)
  };
}

function filteredByCategory(items) {
  if (state.category === "all" || state.category === "pixar") return items;

  return items.filter(item => {
    const animation = isAnimation(item);
    return state.category === "animation" ? animation : !animation;
  });
}

function setViewMode(view) {
  state.view = view;
  state.page = 1;

  els.viewTabs.querySelectorAll("button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  els.catalogFilters.hidden = view !== "catalog";
  els.libraryFilters.hidden = view !== "library";
  els.pagination.hidden = view === "library";
  els.moreFilters.hidden = view !== "catalog";

  if (view !== "catalog") setExtraFiltersOpen(false);

  loadContent();
}

async function loadMyLibrary() {
  if (!assertToken()) return;

  const keys = Object.entries(library.items)
    .filter(([, entry]) => state.libraryFilter === "all" || entry.status === state.libraryFilter)
    .map(([key]) => {
      const [type, id] = key.split(":");
      return { type, id: Number(id), status: library.items[key].status };
    });

  if (!keys.length) {
    els.status.textContent = "";
    els.grid.innerHTML = `<div class="empty">
      <strong>Nessun titolo in libreria.</strong><br><br>
      Tocca l'icona sulle copertine nel catalogo per segnare visti, in corso o da vedere.
    </div>`;
    return;
  }

  els.status.textContent = "Caricamento libreria…";
  skeletons();

  try {
    const items = await Promise.all(
      keys.map(async ({ type, id }) => {
        try {
          const detail = await tmdb(`/${type}/${id}`, { language: LANGUAGE });
          return { ...detail, media_type: type };
        } catch {
          return null;
        }
      })
    );

    let results = items.filter(Boolean);

    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      results = results.filter(item =>
        (item.title || item.name || "").toLowerCase().includes(q)
      );
    }

    results.sort((a, b) => {
      const aTime = getEntry(a.media_type, a.id)?.updatedAt || "";
      const bTime = getEntry(b.media_type, b.id)?.updatedAt || "";
      return bTime.localeCompare(aTime);
    });

    els.status.textContent = results.length
      ? `${results.length} titol${results.length === 1 ? "o" : "i"} in libreria`
      : "Nessun titolo corrisponde alla ricerca.";

    renderCards(results);
  } catch (error) {
    console.error(error);
    els.status.textContent = error.message;
    els.grid.innerHTML = `<div class="empty">Impossibile caricare la libreria.</div>`;
  }
}

async function loadCatalog() {
  if (!assertToken()) return;

  els.status.textContent = "Caricamento catalogo…";
  skeletons();

  try {
    let data;

    if (state.search.trim()) {
      data = await disneySearch(state.search.trim());
    } else if (state.type === "all") {
      const [movies, tv] = await Promise.all([
        discover("movie"),
        discover("tv")
      ]);

      data = {
        page: state.page,
        total_pages: Math.max(movies.total_pages || 1, tv.total_pages || 1),
        total_results: (movies.total_results || 0) + (tv.total_results || 0),
        results: [
          ...(movies.results || []).map(x => ({ ...x, media_type: "movie" })),
          ...(tv.results || []).map(x => ({ ...x, media_type: "tv" }))
        ]
      };

      data.results.sort((a, b) => {
        if (state.sort === "vote_average.desc") return (b.vote_average || 0) - (a.vote_average || 0);
        if (state.sort === "primary_release_date.asc") return releaseDate(a).localeCompare(releaseDate(b));
        if (state.sort === "primary_release_date.desc") return releaseDate(b).localeCompare(releaseDate(a));
        return (b.popularity || 0) - (a.popularity || 0);
      });
    } else {
      data = await discover(state.type);
      data.results = (data.results || []).map(x => ({ ...x, media_type: state.type }));
    }

    let results = filteredByCategory(data.results || []);

    if (state.category === "live") {
      results = results.filter(x => !isAnimation(x));
    }

    if (!state.search && state.page === 1) {
      populateYears(results);
    }

    renderCards(results);
    state.maxPages = Math.min(data.total_pages || 1, 20);

    els.pageInfo.textContent = `${state.page} / ${state.maxPages}`;
    els.prev.disabled = state.page <= 1;
    els.next.disabled = state.page >= state.maxPages;

    els.status.textContent = results.length
      ? ""
      : "Nessun risultato trovato con i filtri selezionati.";
  } catch (error) {
    console.error(error);
    els.status.textContent = error.message;
    els.grid.innerHTML = `<div class="empty">
      Impossibile caricare i dati da TMDB.<br>
      Controlla token, connessione e configurazione API.
    </div>`;
  }
}

function loadContent() {
  updateLibraryStats();
  if (state.view === "library") {
    loadMyLibrary();
  } else {
    loadCatalog();
  }
}

function populateYears(results) {
  const current = state.year;
  const years = new Set();

  results.forEach(item => {
    const y = yearOf(item);
    if (/^\d{4}$/.test(y)) years.add(y);
  });

  for (let y = new Date().getFullYear(); y >= 1937; y--) years.add(String(y));

  const sorted = [...years].sort((a, b) => Number(b) - Number(a));

  els.year.innerHTML = `<option value="all">Tutti</option>` +
    sorted.map(y => `<option value="${y}">${y}</option>`).join("");

  els.year.value = current;
}

function applyCardStatusUI(card, type, id) {
  const status = getStatus(type, id);
  const statusBtn = card.querySelector(".status-btn");
  const badge = card.querySelector(".status-badge");
  const quickActions = card.querySelectorAll(".quick-action");

  card.dataset.status = status;
  card.classList.toggle("has-status", status !== "none");
  statusBtn.dataset.status = status;
  statusBtn.classList.toggle("is-active", status !== "none");

  if (status === "none") {
    statusBtn.innerHTML = statusIconMarkup("none");
    statusBtn.title = "Segna stato";
    statusBtn.setAttribute("aria-label", "Segna stato");
    badge.hidden = true;
  } else {
    const meta = STATUS_META[status];
    statusBtn.innerHTML = statusIconMarkup(status);
    statusBtn.title = meta.label;
    statusBtn.setAttribute("aria-label", meta.label);
    badge.textContent = meta.short;
    badge.hidden = false;
    badge.dataset.status = status;
  }

  quickActions.forEach(btn => {
    const isActive = btn.dataset.status === status;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
    btn.innerHTML = statusIconMarkup(btn.dataset.status, isActive);
  });
}

function renderCards(items) {
  if (!items.length) {
    els.grid.innerHTML = `<div class="empty">Nessun titolo da mostrare.</div>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  const template = document.querySelector("#cardTemplate");

  items.forEach((item, index) => {
    const node = template.content.cloneNode(true);
    const card = node.querySelector(".movie-card");
    const img = node.querySelector(".poster");
    const posterBtn = node.querySelector(".poster-btn");
    const statusBtn = node.querySelector(".status-btn");
    const title = node.querySelector(".card-title");
    const sub = node.querySelector(".card-sub");

    card.dataset.mediaType = item.media_type;
    card.dataset.mediaId = String(item.id);
    card.style.animationDelay = `${Math.min(index * 20, 200)}ms`;

    img.alt = item.title || item.name || "Poster";
    img.src = poster(item.poster_path);
    img.onerror = () => {
      img.src = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750">
          <rect width="100%" height="100%" fill="#dfe3ea"/>
          <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-family="Arial" font-size="26" fill="#6f7480">No poster</text>
        </svg>`
      );
    };

    posterBtn.addEventListener("click", event => {
      event.stopPropagation();
      openDetails(item.media_type, item.id);
    });

    card.addEventListener("click", event => {
      if (event.target.closest("button")) return;
      setStatus(item.media_type, item.id, "watched");
      applyCardStatusUI(card, item.media_type, item.id);
      if (navigator.vibrate) navigator.vibrate(10);
    });

    statusBtn.addEventListener("click", event => {
      event.stopPropagation();
      const newStatus = cycleStatus(item.media_type, item.id);
      applyCardStatusUI(card, item.media_type, item.id);
      if (navigator.vibrate) navigator.vibrate(10);
      if (state.view === "library" && state.libraryFilter !== "all" && newStatus !== state.libraryFilter && newStatus === "none") {
        card.remove();
        if (!els.grid.querySelector(".movie-card")) {
          loadMyLibrary();
        }
      }
    });

    card.querySelectorAll(".quick-action").forEach(action => {
      action.addEventListener("click", event => {
        event.stopPropagation();
        const requestedStatus = action.dataset.status;
        const currentStatus = getStatus(item.media_type, item.id);
        const nextStatus = currentStatus === requestedStatus ? "none" : requestedStatus;
        setStatus(item.media_type, item.id, nextStatus);
        applyCardStatusUI(card, item.media_type, item.id);
        if (navigator.vibrate) navigator.vibrate(12);
        if (state.view === "library" && state.libraryFilter !== "all" && nextStatus !== state.libraryFilter && nextStatus === "none") {
          card.remove();
          if (!els.grid.querySelector(".movie-card")) {
            loadMyLibrary();
          }
        }
      });
    });

    applyCardStatusUI(card, item.media_type, item.id);

    title.textContent = item.title || item.name || "Senza titolo";
    sub.textContent = `${mediaLabel(item)} · ${yearOf(item)} · ★ ${score(item)}`;
    card.title = `${title.textContent} — ${sub.textContent}`;

    fragment.appendChild(node);
  });

  els.grid.replaceChildren(fragment);
}

async function openDetails(type, id) {
  els.modal.hidden = false;
  document.body.style.overflow = "hidden";
  els.modalContent.innerHTML = `<div class="modal-loading">Caricamento…</div>`;

  try {
    const detail = await tmdb(`/${type}/${id}`, {
      language: LANGUAGE,
      append_to_response: "credits,videos"
    });

    renderDetails(detail, type);
  } catch (error) {
    els.modalContent.innerHTML = `<div class="modal-loading">${error.message}</div>`;
  }
}

function renderStatusPicker(type, id) {
  const current = getStatus(type, id);

  return `
    <div class="status-picker">
      <p class="status-picker-label">Il mio stato</p>
      <div class="status-picker-btns">
        ${STATUS_ORDER.filter(s => s !== "none").map(status => `
          <button type="button"
            class="status-pick${current === status ? " active" : ""}"
            data-status="${status}">
            <span class="status-pick-icon">${STATUS_META[status].icon}</span>
            ${STATUS_META[status].label}
          </button>
        `).join("")}
        ${current !== "none" ? `
          <button type="button" class="status-pick status-pick-clear" data-status="none">
            Rimuovi
          </button>
        ` : ""}
      </div>
    </div>
  `;
}

function bindStatusPicker(type, id) {
  els.modalContent.querySelectorAll(".status-pick").forEach(btn => {
    btn.addEventListener("click", () => {
      setStatus(type, id, btn.dataset.status);
      els.modalContent.querySelector(".status-picker").outerHTML = renderStatusPicker(type, id);
      bindStatusPicker(type, id);
      refreshVisibleCards(type, id);
      if (state.view === "library") loadMyLibrary();
    });
  });
}

function refreshVisibleCards(type, id) {
  const card = els.grid.querySelector(
    `.movie-card[data-media-type="${type}"][data-media-id="${id}"]`
  );
  if (card) applyCardStatusUI(card, type, id);
}

function renderDetails(item, type) {
  const title = item.title || item.name || "Senza titolo";
  const date = releaseDate(item);
  const trailer = (item.videos?.results || []).find(video =>
    video.site === "YouTube" && video.type === "Trailer"
  );

  const cast = (item.credits?.cast || []).slice(0, 8);

  els.modalContent.innerHTML = `
    <div class="detail-hero" style="background-image:url('${backdrop(item.backdrop_path) || poster(item.poster_path, "w780")}')">
      <div class="detail-content">
        <div class="detail-layout">
          <img class="detail-poster" src="${poster(item.poster_path, "w500")}" alt="${escapeHtml(title)}">
          <div class="detail-copy">
            <div class="detail-chips">
              <span class="chip-tag">${type === "tv" ? "Serie" : "Film"}</span>
              ${date ? `<span class="chip-tag">${date.slice(0, 4)}</span>` : ""}
              <span class="chip-tag">★ ${score(item)}</span>
            </div>
            <h2 id="modalTitle">${escapeHtml(title)}</h2>
            ${item.tagline ? `<p class="detail-tagline">${escapeHtml(item.tagline)}</p>` : ""}
          </div>
        </div>
      </div>
    </div>

    <div class="detail-body">
      ${renderStatusPicker(type, item.id)}

      ${item.overview ? `<h3>Trama</h3><p class="overview">${escapeHtml(item.overview)}</p>` : ""}

      ${trailer ? `
        <h3>Trailer</h3>
        <a class="trailer" href="https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}"
           target="_blank" rel="noopener">Guarda il trailer ↗</a>
      ` : ""}

      ${cast.length ? `
        <h3>Cast</h3>
        <div class="cast">
          ${cast.map(person => `
            <div class="cast-item">
              <img src="${poster(person.profile_path, "w185") || placeholderPerson()}" alt="${escapeHtml(person.name)}" loading="lazy">
              <strong>${escapeHtml(person.name)}</strong>
              <span>${escapeHtml(person.character || "")}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;

  bindStatusPicker(type, item.id);
}

function placeholderPerson() {
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="185" height="240">
      <rect width="100%" height="100%" fill="#dfe3ea"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial" font-size="18" fill="#6f7480">No photo</text>
    </svg>`
  );
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function closeModal() {
  els.modal.hidden = true;
  document.body.style.overflow = "";
}

document.querySelectorAll("#typeFilters button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#typeFilters button").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    state.type = button.dataset.type;
    state.page = 1;
    loadContent();
  });
});

document.querySelectorAll("#categoryFilters button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#categoryFilters button").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    state.category = button.dataset.category;
    state.page = 1;
    loadContent();
  });
});

document.querySelectorAll("#libraryStatusFilters button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#libraryStatusFilters button").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    state.libraryFilter = button.dataset.libraryFilter;
    loadMyLibrary();
  });
});

els.viewTabs.querySelectorAll("button").forEach(button => {
  button.addEventListener("click", () => setViewMode(button.dataset.view));
});

els.sort.addEventListener("change", () => {
  state.sort = els.sort.value;
  state.page = 1;
  updateFilterBadge();
  loadContent();
});

els.year.addEventListener("change", () => {
  state.year = els.year.value;
  state.page = 1;
  updateFilterBadge();
  loadContent();
});

els.moreFilters?.addEventListener("click", () => {
  setExtraFiltersOpen(els.extraFilters.hidden);
});

els.search.addEventListener("input", () => {
  state.search = els.search.value;
  els.clearSearch.hidden = !state.search;

  clearTimeout(state.debounce);
  state.debounce = setTimeout(() => {
    state.page = 1;
    loadContent();
  }, 400);
});

els.clearSearch.addEventListener("click", () => {
  els.search.value = "";
  state.search = "";
  els.clearSearch.hidden = true;
  state.page = 1;
  loadContent();
  els.search.focus();
});

els.prev.addEventListener("click", () => {
  if (state.page > 1) {
    state.page--;
    loadCatalog();
    els.grid.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

els.next.addEventListener("click", () => {
  if (state.page < state.maxPages) {
    state.page++;
    loadCatalog();
    els.grid.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.querySelectorAll("[data-close-modal]").forEach(el => {
  el.addEventListener("click", closeModal);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !els.modal.hidden) closeModal();
});

els.exportBtn.addEventListener("click", exportLibrary);

els.importBtn.addEventListener("click", () => els.importFile.click());

els.importFile.addEventListener("change", async () => {
  const file = els.importFile.files?.[0];
  els.importFile.value = "";
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const count = Object.keys(data.items || {}).length;

    const replace = count > 0 && confirm(
      `Trovati ${count} titoli.\n\nOK = sostituisci la libreria attuale\nAnnulla = unisci con quella esistente`
    );

    importLibrary(data, replace ? "replace" : "merge");
    loadContent();
    els.status.textContent = `Import completato (${Object.keys(library.items).length} titoli).`;
  } catch (error) {
    alert(`Import fallito: ${error.message}`);
  }
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("disney-theme", theme);
  els.themeToggle.textContent = theme === "dark" ? "☾" : "☼";
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    theme === "dark" ? "#08090b" : "#f7f8fb"
  );
}

const savedTheme = localStorage.getItem("disney-theme");
applyTheme(savedTheme || "light");

els.themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

loadLibrary();
updateLibraryStats();
updateFilterBadge();
loadContent();
