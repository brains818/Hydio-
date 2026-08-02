/* Hydio - Armenian radio player.
 *
 * Station data lives in stations.json. Every station carries an ordered list of
 * candidate stream URLs; the player walks that list and falls back to the next
 * one whenever a stream errors out or stalls, which is how it copes with the
 * fairly volatile Icecast/Shoutcast endpoints most of these stations run on.
 */

const STORE = {
  volume: "hydio.volume",
  muted: "hydio.muted",
  last: "hydio.lastStation",
  favs: "hydio.favorites",
  // Versioned: bumping this discards health results cached against an older
  // station list (or gathered somewhere that couldn't load audio at all).
  health: "hydio.health.v2",
};

const CONNECT_TIMEOUT_MS = 9000;
const PROBE_TIMEOUT_MS = 5000;
const PROBE_CONCURRENCY = 8;

const el = (id) => document.getElementById(id);

const statusEl = el("status");
const listEl = el("stations");
const emptyEl = el("empty");
const chipsEl = el("chips");
const countEl = el("count");
const searchEl = el("search");
const bannerEl = el("mixed-warning");
const checkAllBtn = el("check-all");
const showLinksBtn = el("show-links");
const linksPanel = el("links-panel");
const linksList = el("links-list");

const audio = el("audio");
const playPauseBtn = el("play-pause");
const prevBtn = el("prev");
const nextBtn = el("next");
const favCurrentBtn = el("fav-current");
const npDirect = el("np-direct");
const volumeEl = el("volume");
const muteBtn = el("mute");
const sleepEl = el("sleep");
const npName = el("np-name");
const npState = el("np-state");
let npLogo = el("np-logo");

/** True when the page itself is on HTTPS, in which case plain-http streams are blocked. */
const PAGE_IS_HTTPS = location.protocol === "https:";

/* Whether this page is embedded in a frame.
 *
 * It matters for the ↗ links: a sandboxed iframe without allow-popups drops
 * target="_blank" navigations on the floor - the tap appears to do nothing at
 * all. Top-level navigation on user activation is far more widely permitted,
 * so when framed we aim there instead of at a new tab. */
const IS_FRAMED = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin parent - definitely framed
  }
})();

const DIRECT_TARGET = IS_FRAMED ? "_top" : "_blank";

let stations = [];
let visible = [];
let activeId = null;
let activeStreamIdx = 0;
let connectTimer = null;
let sleepTimer = null;
let query = "";
let filter = "all";
/* Whether anything has ever played or probed successfully here. Until it has,
 * a failure says more about the environment than about the station, so we
 * don't record "no answer" against it. */
let anySuccess = false;

const favorites = new Set(readJSON(STORE.favs, []));
const health = readJSON(STORE.health, {}); // id -> "ok" | "dead"

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode, quota - not worth failing over */
  }
}

/* ------------------------------------------------------------------ data */

async function load() {
  statusEl.textContent = "Loading stations…";
  try {
    // The single-file build (tools/build-standalone.js) injects the database
    // directly, since a bundled page has no stations.json to fetch.
    let data = window.HYDIO_STATIONS;
    if (!data) {
      const res = await fetch("stations.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    }
    stations = (data.stations || []).map((s) => ({
      ...s,
      streams: (s.streams || []).filter(Boolean),
    }));
  } catch (err) {
    console.error(err);
    statusEl.innerHTML =
      "Could not load <code>stations.json</code>. If you opened this page as a file, " +
      "browsers block that fetch - serve the folder over HTTP instead, e.g. " +
      "<code>python3 -m http.server 8000</code>, then open <code>http://localhost:8000</code>.";
    return;
  }

  const blocked = stations.filter((s) => playable(s).length === 0).length;
  if (PAGE_IS_HTTPS && blocked > 0) bannerEl.hidden = false;

  statusEl.textContent = "";
  renderChips();
  render();
  restoreLast();
}

/** Streams the browser is actually allowed to load from this page. */
function playable(station) {
  if (!PAGE_IS_HTTPS) return station.streams;
  return station.streams.filter((u) => u.startsWith("https://"));
}

/* Best URL to hand to the browser as a plain navigation.
 *
 * This is the escape hatch that always works. Mixed-content and CSP rules
 * govern what a *page* may load as a subresource; neither applies to a
 * top-level navigation. So opening the raw stream in a new tab plays even the
 * http-only stations from an HTTPS page, and plays anywhere in-page audio is
 * blocked outright. HTTPS is still preferred when the station offers it. */
function directURL(station) {
  return station.streams.find((u) => u.startsWith("https://")) || station.streams[0];
}

function openDirectLink(station, label) {
  const a = document.createElement("a");
  a.className = "open-direct";
  a.href = directURL(station);
  a.target = DIRECT_TARGET;
  a.rel = "noopener noreferrer";
  a.textContent = label;
  a.title = `Play ${station.name} directly (${directURL(station)}) - works even where this page can't play it`;
  a.setAttribute("aria-label", `Play ${station.name} directly`);
  a.addEventListener("click", (e) => e.stopPropagation());
  return a;
}

const byId = (id) => stations.find((s) => s.id === id);

/* --------------------------------------------------------------- filters */

function allTags() {
  const counts = new Map();
  for (const s of stations) {
    for (const t of s.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([t]) => t);
}

function renderChips() {
  chipsEl.innerHTML = "";
  const options = [
    ["all", "All"],
    ["favorites", "★ Favorites"],
    ...allTags().map((t) => [t, t]),
  ];

  for (const [value, label] of options) {
    const b = document.createElement("button");
    b.className = "chip" + (filter === value ? " on" : "");
    b.textContent = label;
    b.addEventListener("click", () => {
      filter = value;
      renderChips();
      render();
    });
    chipsEl.appendChild(b);
  }
}

function matches(station) {
  if (filter === "favorites" && !favorites.has(station.id)) return false;
  if (filter !== "all" && filter !== "favorites" && !(station.tags || []).includes(filter)) {
    return false;
  }
  if (!query) return true;

  const haystack = [
    station.name,
    station.nameHy || "",
    station.freq || "",
    station.city || "",
    (station.tags || []).join(" "),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

/* ---------------------------------------------------------------- render */

function initials(name) {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function logoNode(station, size) {
  const box = document.createElement("div");
  box.className = size === "sm" ? "np-logo" : "logo";
  box.textContent = initials(station.name);
  if (station.logo) {
    const img = document.createElement("img");
    img.src = station.logo;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("error", () => img.remove());
    img.addEventListener("load", () => {
      box.textContent = "";
      box.appendChild(img);
    });
  }
  return box;
}

function render() {
  // Curated-list stations first: they're the ones most likely to still play.
  visible = stations.filter(matches).sort((a, b) => (b.checked ? 1 : 0) - (a.checked ? 1 : 0));
  listEl.innerHTML = "";
  emptyEl.hidden = visible.length > 0;

  countEl.textContent =
    visible.length === stations.length
      ? `${stations.length} stations`
      : `${visible.length} of ${stations.length} stations`;

  for (const station of visible) {
    listEl.appendChild(card(station));
  }
}

function card(station) {
  const li = document.createElement("li");
  li.className = "station" + (station.id === activeId ? " active" : "");
  li.tabIndex = 0;
  li.setAttribute("role", "button");

  const usable = playable(station);
  const blocked = usable.length === 0;

  li.appendChild(logoNode(station, "lg"));

  const meta = document.createElement("div");
  meta.className = "meta";

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = station.name;
  name.title = station.name;

  const sub = document.createElement("div");
  sub.className = "sub";
  sub.textContent = [station.freq, station.city, station.nameHy].filter(Boolean).join(" · ");
  sub.title = sub.textContent;

  const pills = document.createElement("div");
  pills.className = "pills";
  for (const tag of (station.tags || []).slice(0, 3)) {
    const p = document.createElement("span");
    p.className = "pill";
    p.textContent = tag;
    pills.appendChild(p);
  }
  if (station.checked) {
    const p = pill("curated", "pill-chk");
    p.title = "Primary stream comes from a curated, checked list";
    pills.appendChild(p);
  }
  if (blocked) pills.appendChild(pill("http only", "pill-warn"));
  if (health[station.id] === "ok") pills.appendChild(pill("online", "pill-ok"));
  if (health[station.id] === "dead") pills.appendChild(pill("no answer", "pill-dead"));

  meta.append(name, sub, pills);
  li.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const fav = document.createElement("button");
  fav.className = "fav" + (favorites.has(station.id) ? " on" : "");
  fav.textContent = favorites.has(station.id) ? "★" : "☆";
  fav.title = "Favorite";
  fav.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFavorite(station.id);
  });

  const hint = document.createElement("span");
  if (station.id === activeId && !audio.paused) {
    hint.className = "bars";
    hint.innerHTML = "<i></i><i></i><i></i>";
  } else {
    hint.className = "play-hint";
    hint.textContent = "▶";
  }

  actions.append(fav, openDirectLink(station, "↗"), hint);
  li.appendChild(actions);

  if (blocked) {
    li.title =
      "This station only publishes a plain-http stream, which this HTTPS page cannot load in-page. " +
      "Use ↗ to open it directly - that still plays.";
  }

  // Blocked stations stay selectable: playStation surfaces the ↗ fallback.
  const start = () => playStation(station.id);
  li.addEventListener("click", start);
  li.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      start();
    }
  });

  return li;
}

function pill(text, cls) {
  const p = document.createElement("span");
  p.className = `pill ${cls}`;
  p.textContent = text;
  return p;
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  writeJSON(STORE.favs, [...favorites]);
  syncFavButton();
  render();
}

/* -------------------------------------------------------------- playback */

function playStation(id, streamIdx = 0) {
  const station = byId(id);
  if (!station) return;

  const urls = playable(station);
  if (urls.length === 0) {
    activeId = id;
    syncDirectLink(station);
    npName.textContent = station.name;
    setState("Blocked here — tap ↗ to play it");
    favCurrentBtn.disabled = false;
    syncFavButton();
    render();
    return;
  }
  if (streamIdx >= urls.length) {
    if (anySuccess) {
      health[station.id] = "dead";
      writeJSON(STORE.health, health);
    }
    setState(`Wouldn't play here — tap ↗ to open it`);
    render();
    return;
  }

  activeId = id;
  activeStreamIdx = streamIdx;
  writeJSON(STORE.last, id);

  clearTimeout(connectTimer);
  audio.src = urls[streamIdx];
  audio.load();
  audio.play().catch((err) => {
    // Autoplay rejection is a user-gesture problem, not a bad stream.
    if (err && err.name === "NotAllowedError") setState("Press play to start");
    else nextStream();
  });

  npName.textContent = station.name;
  setState(urls.length > 1 ? `Connecting… (stream ${streamIdx + 1}/${urls.length})` : "Connecting…");
  showNowPlayingLogo(station);
  playPauseBtn.disabled = false;
  prevBtn.disabled = nextBtn.disabled = false;
  favCurrentBtn.disabled = false;
  syncFavButton();
  syncDirectLink(station);
  updateMediaSession(station);
  render();

  connectTimer = setTimeout(() => {
    if (audio.readyState < 2 || audio.paused) nextStream();
  }, CONNECT_TIMEOUT_MS);
}

function showNowPlayingLogo(station) {
  const node = logoNode(station, "sm");
  node.id = "np-logo";
  npLogo.replaceWith(node);
  npLogo = node;
}

function nextStream() {
  if (!activeId) return;
  playStation(activeId, activeStreamIdx + 1);
}

function step(delta) {
  const pool = visible.length ? visible : stations;
  const idx = pool.findIndex((s) => s.id === activeId);
  for (let i = 1; i <= pool.length; i++) {
    const candidate = pool[(idx + delta * i + pool.length * i) % pool.length];
    if (playable(candidate).length > 0) {
      playStation(candidate.id);
      return;
    }
  }
}

function setState(text) {
  npState.textContent = text;
}

function syncFavButton() {
  const on = activeId && favorites.has(activeId);
  favCurrentBtn.classList.toggle("on", !!on);
  favCurrentBtn.textContent = on ? "★" : "☆";
}

function syncDirectLink(station) {
  if (!station) {
    npDirect.hidden = true;
    return;
  }
  npDirect.href = directURL(station);
  npDirect.target = DIRECT_TARGET;
  npDirect.title = `Play ${station.name} directly (${directURL(station)})`;
  npDirect.hidden = false;
}

function updateMediaSession(station) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: station.name,
    artist: [station.freq, station.city].filter(Boolean).join(" · ") || "Armenian radio",
    album: "Hydio",
    artwork: station.logo ? [{ src: station.logo, sizes: "512x512" }] : [],
  });
  navigator.mediaSession.setActionHandler("play", () => audio.play());
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
  navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
}

audio.addEventListener("playing", () => {
  clearTimeout(connectTimer);
  playPauseBtn.textContent = "⏸";
  setState("Playing");
  anySuccess = true;
  if (activeId) {
    health[activeId] = "ok";
    writeJSON(STORE.health, health);
  }
  render();
});

audio.addEventListener("pause", () => {
  playPauseBtn.textContent = "▶";
  if (npState.textContent === "Playing") setState("Paused");
  render();
});

audio.addEventListener("waiting", () => setState("Buffering…"));

audio.addEventListener("error", () => {
  clearTimeout(connectTimer);
  nextStream();
});

// Live streams should not "end"; if they do, the source dropped us.
audio.addEventListener("ended", () => nextStream());

playPauseBtn.addEventListener("click", () => {
  if (!activeId) return;
  // After a reload the card is selected but nothing is loaded yet.
  if (!audio.src) {
    playStation(activeId);
    return;
  }
  if (audio.paused) audio.play().catch(() => nextStream());
  else audio.pause();
});

prevBtn.addEventListener("click", () => step(-1));
nextBtn.addEventListener("click", () => step(1));
favCurrentBtn.addEventListener("click", () => activeId && toggleFavorite(activeId));

/* ---------------------------------------------------------- volume/sleep */

function applyVolume() {
  audio.volume = Number(volumeEl.value);
  muteBtn.textContent = audio.muted || audio.volume === 0 ? "🔇" : audio.volume < 0.5 ? "🔉" : "🔊";
}

volumeEl.addEventListener("input", () => {
  audio.muted = false;
  applyVolume();
  writeJSON(STORE.volume, volumeEl.value);
  writeJSON(STORE.muted, false);
});

muteBtn.addEventListener("click", () => {
  audio.muted = !audio.muted;
  writeJSON(STORE.muted, audio.muted);
  applyVolume();
});

sleepEl.addEventListener("change", () => {
  clearTimeout(sleepTimer);
  const minutes = Number(sleepEl.value);
  if (!minutes) return;
  sleepTimer = setTimeout(() => {
    audio.pause();
    setState("Stopped by sleep timer");
    sleepEl.value = "0";
  }, minutes * 60 * 1000);
});

/* ---------------------------------------------------------- search + keys */

searchEl.addEventListener("input", () => {
  query = searchEl.value.trim().toLowerCase();
  render();
});

document.addEventListener("keydown", (e) => {
  const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
  if (e.key === "/" && !typing) {
    e.preventDefault();
    searchEl.focus();
    searchEl.select();
    return;
  }
  if (typing) return;

  if (e.key === " ") {
    e.preventDefault();
    playPauseBtn.click();
  } else if (e.key === "ArrowRight") {
    step(1);
  } else if (e.key === "ArrowLeft") {
    step(-1);
  } else if (e.key.toLowerCase() === "f" && activeId) {
    toggleFavorite(activeId);
  }
});

/* ------------------------------------------------------- raw link listing */

/* The last-resort escape hatch. Every other route to audio depends on
 * something the page may not be allowed to do - load external media, open a
 * new tab, navigate the top frame. Printing the URLs as visible text depends
 * on nothing: worst case the user long-presses one and pastes it elsewhere. */
function renderLinks() {
  linksList.innerHTML = "";
  for (const station of stations) {
    const li = document.createElement("li");

    const name = document.createElement("div");
    name.className = "links-name";
    name.textContent = [station.name, station.freq].filter(Boolean).join(" · ");
    li.appendChild(name);

    for (const url of station.streams) {
      const a = document.createElement("a");
      a.className = "links-url";
      a.href = url;
      a.target = DIRECT_TARGET;
      a.rel = "noopener noreferrer";
      a.textContent = url;
      li.appendChild(a);
    }
    linksList.appendChild(li);
  }
}

showLinksBtn.addEventListener("click", () => {
  const showing = linksPanel.hidden;
  if (showing && !linksList.childElementCount) renderLinks();
  linksPanel.hidden = !showing;
  listEl.hidden = showing;
  emptyEl.hidden = true;
  showLinksBtn.textContent = showing ? "Back to stations" : "Stream links";
});

/* -------------------------------------------------------- stream probing */

/** Resolves true if the browser can start decoding this URL within the timeout. */
function probe(url) {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = "auto";
    a.muted = true;
    let settled = false;

    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      a.removeAttribute("src");
      a.load();
      resolve(ok);
    };

    const timer = setTimeout(() => finish(false), PROBE_TIMEOUT_MS);
    a.addEventListener("loadeddata", () => finish(true));
    a.addEventListener("canplay", () => finish(true));
    a.addEventListener("error", () => finish(false));

    a.src = url;
    a.load();
  });
}

async function probeStation(station) {
  for (const url of playable(station)) {
    if (await probe(url)) {
      anySuccess = true;
      return "ok";
    }
  }
  return "dead";
}

checkAllBtn.addEventListener("click", async () => {
  checkAllBtn.disabled = true;

  // Always start from a clean slate so a run can never show stale verdicts.
  for (const key of Object.keys(health)) delete health[key];
  render();

  const targets = stations.filter((s) => playable(s).length > 0);
  let done = 0;

  // Results are held aside until the run finishes. Committing them as they
  // arrive would flash "no answer" on stations the run is about to exonerate.
  const results = {};

  const queue = [...targets];
  const worker = async () => {
    while (queue.length) {
      const station = queue.shift();
      results[station.id] = await probeStation(station);
      done += 1;
      statusEl.textContent = `Checking streams… ${done}/${targets.length}`;
    }
  };

  await Promise.all(Array.from({ length: PROBE_CONCURRENCY }, worker));

  const ok = targets.filter((s) => results[s.id] === "ok").length;

  // Nothing at all responding across dozens of independent hosts means this
  // page can't load external audio, not that every station is down. Reporting
  // them all dead would be actively misleading, so discard the run.
  if (ok === 0 && targets.length >= 5) {
    statusEl.textContent =
      "No station responded — this page is blocked from loading external audio, so the check " +
      "can't tell you anything about the stations. Use ↗ to play one, or run the app over http://.";
  } else {
    Object.assign(health, results);
    writeJSON(STORE.health, health);
    statusEl.textContent = `${ok} of ${targets.length} stations responded. Results are cached locally.`;
  }

  checkAllBtn.disabled = false;
  render();
});

/* ------------------------------------------------------------- bootstrap */

function restoreLast() {
  const last = readJSON(STORE.last, null);
  const station = last && byId(last);
  if (!station) return;
  // Load the card selection without autoplaying (browsers block that anyway).
  activeId = station.id;
  npName.textContent = station.name;
  showNowPlayingLogo(station);
  setState("Press play to resume");
  playPauseBtn.disabled = false;
  prevBtn.disabled = nextBtn.disabled = false;
  favCurrentBtn.disabled = false;
  syncFavButton();
  syncDirectLink(station);
  render();
}

const savedVolume = readJSON(STORE.volume, null);
if (savedVolume !== null) volumeEl.value = savedVolume;
audio.muted = readJSON(STORE.muted, false) === true;
applyVolume();

load();
