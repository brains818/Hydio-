#!/usr/bin/env node
/* Regenerates playlist.m3u (and the iOS app's copy) from stations.json.
 *
 *   node tools/generate-playlist.js
 *
 * stations.json is the single source of truth. The M3U files are derived so the
 * same stations work in other media players (VLC, mpv) and in the SwiftUI app
 * under ios/, which reads its bundled playlist.m3u at launch.
 *
 * Each station appears once, using its primary stream. Any alternate endpoints
 * are kept as `# alt:` comments so nothing is lost when round-tripping.
 */

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "stations.json"), "utf8"));

const lines = [
  "#EXTM3U",
  "# Hydio - Armenian radio stations",
  `# Generated from stations.json (${data.updated}) - do not edit by hand.`,
  "# Edit stations.json, then run: node tools/generate-playlist.js",
  "#",
  "# One entry per station, primary stream first. Alternate endpoints for the",
  "# same station follow as `# alt:` comments; the web app tries them in order.",
  "",
];

for (const station of data.stations) {
  const label = [station.name, station.freq].filter(Boolean).join(" ");
  const logo = station.logo ? ` tvg-logo="${station.logo}"` : "";
  const group = (station.tags || [])[0] || "radio";
  const [primary, ...alternates] = station.streams;

  lines.push(`#EXTINF:-1${logo} group-title="${group}",${label}`);
  lines.push(primary);
  for (const alt of alternates) lines.push(`# alt: ${alt}`);
  lines.push("");
}

const out = lines.join("\n");
const targets = [
  path.join(root, "playlist.m3u"),
  path.join(root, "ios", "HydioRadio", "playlist.m3u"),
];

for (const target of targets) {
  if (!fs.existsSync(path.dirname(target))) continue;
  fs.writeFileSync(target, out);
  console.log(`wrote ${path.relative(root, target)}`);
}

const streamCount = data.stations.reduce((n, s) => n + s.streams.length, 0);
console.log(`${data.stations.length} stations, ${streamCount} stream URLs`);
