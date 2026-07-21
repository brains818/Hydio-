const PLACEHOLDER = "REPLACE_WITH_STREAM_URL";

const statusEl = document.getElementById("status");
const listEl = document.getElementById("stations");
const searchEl = document.getElementById("search");
const audio = document.getElementById("audio");
const playPauseBtn = document.getElementById("play-pause");
const volumeEl = document.getElementById("volume");
const nowPlayingName = document.getElementById("now-playing-name");
const nowPlayingState = document.getElementById("now-playing-state");

let stations = [];
let activeIndex = -1;

function parseM3U(text) {
  const lines = text.split(/\r?\n/);
  const result = [];
  let pendingName = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#EXTM3U")) continue;

    if (line.startsWith("#EXTINF")) {
      const comma = line.indexOf(",");
      pendingName = comma >= 0 ? line.slice(comma + 1).trim() : "Unnamed station";
      continue;
    }

    if (line.startsWith("#")) continue; // other comments

    // Non-comment line: it's a URL (or the placeholder)
    result.push({
      name: pendingName || line,
      url: line,
      disabled: line === PLACEHOLDER,
    });
    pendingName = null;
  }

  return result;
}

async function loadPlaylist() {
  statusEl.textContent = "Loading playlist...";
  try {
    const res = await fetch("playlist.m3u", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    stations = parseM3U(text);
    if (stations.length === 0) {
      statusEl.textContent = "playlist.m3u has no stations yet.";
      return;
    }
    const usable = stations.filter((s) => !s.disabled).length;
    statusEl.textContent =
      usable === stations.length
        ? ""
        : `${stations.length - usable} station(s) still need a real stream URL in playlist.m3u.`;
    renderStations(stations);
  } catch (err) {
    statusEl.textContent =
      "Could not load playlist.m3u. If you opened this file directly (file://), " +
      "run a local server instead, e.g.: python3 -m http.server, then open http://localhost:8000";
    console.error(err);
  }
}

function renderStations(list) {
  listEl.innerHTML = "";
  list.forEach((station) => {
    const realIndex = stations.indexOf(station);
    const li = document.createElement("li");
    li.className = "station" + (realIndex === activeIndex ? " active" : "");
    li.title = station.disabled ? "No stream URL set yet - edit playlist.m3u" : "";

    const name = document.createElement("span");
    name.className = "station-name";
    name.textContent = station.name;

    const icon = document.createElement("span");
    icon.className = "station-icon";
    icon.textContent = station.disabled ? "⚠" : realIndex === activeIndex ? "♪" : "▶";

    li.append(name, icon);

    if (station.disabled) {
      li.style.opacity = "0.5";
      li.style.cursor = "not-allowed";
    } else {
      li.addEventListener("click", () => playStation(realIndex));
    }

    listEl.appendChild(li);
  });
}

function playStation(index) {
  const station = stations[index];
  if (!station || station.disabled) return;

  activeIndex = index;
  audio.src = station.url;
  audio.play().catch((err) => {
    nowPlayingState.textContent = "Playback failed";
    console.error(err);
  });

  nowPlayingName.textContent = station.name;
  playPauseBtn.disabled = false;
  playPauseBtn.textContent = "⏸";
  renderStations(stations);
  localStorage.setItem("hydio.lastStationIndex", String(index));
}

playPauseBtn.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch((err) => console.error(err));
  } else {
    audio.pause();
  }
});

audio.addEventListener("playing", () => {
  nowPlayingState.textContent = "Playing";
  playPauseBtn.textContent = "⏸";
});
audio.addEventListener("pause", () => {
  nowPlayingState.textContent = "Paused";
  playPauseBtn.textContent = "▶";
});
audio.addEventListener("waiting", () => {
  nowPlayingState.textContent = "Buffering...";
});
audio.addEventListener("error", () => {
  nowPlayingState.textContent = "Stream error - check the URL in playlist.m3u";
});

volumeEl.addEventListener("input", () => {
  audio.volume = Number(volumeEl.value);
  localStorage.setItem("hydio.volume", volumeEl.value);
});

searchEl.addEventListener("input", () => {
  const q = searchEl.value.trim().toLowerCase();
  const filtered = q
    ? stations.filter((s) => s.name.toLowerCase().includes(q))
    : stations;
  renderStations(filtered);
});

// Restore saved volume
const savedVolume = localStorage.getItem("hydio.volume");
if (savedVolume !== null) {
  volumeEl.value = savedVolume;
}
audio.volume = Number(volumeEl.value);

loadPlaylist();
