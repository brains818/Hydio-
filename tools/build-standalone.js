#!/usr/bin/env node
/* Bundles the app into one self-contained HTML file.
 *
 *   node tools/build-standalone.js              -> dist/hydio-standalone.html
 *   node tools/build-standalone.js --fragment   -> dist/hydio-fragment.html
 *   node tools/build-standalone.js --note "…"   -> adds a banner at the top
 *
 * CSS, JS and the whole station database are inlined, so the result runs with
 * no server and no sibling files. `--fragment` omits the document scaffolding
 * (doctype/html/head/body) for hosts that supply their own wrapper.
 *
 * Note that a single file opened over file:// still cannot play the http-only
 * stations from an https context, and some hosts forbid external media
 * entirely - see README.
 */

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const args = process.argv.slice(2);
const fragment = args.includes("--fragment");
const noteIdx = args.indexOf("--note");
const note = noteIdx >= 0 ? args[noteIdx + 1] : null;

const html = read("index.html");
const css = read("style.css");
const js = read("app.js");
const stations = JSON.parse(read("stations.json"));

// Pull the <body> contents out of index.html so markup lives in exactly one place.
const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
if (!bodyMatch) throw new Error("index.html: could not find <body>");

let body = bodyMatch[1]
  .replace(/<script[^>]*src=["']app\.js["'][^>]*>\s*<\/script>/i, "")
  .trim();

if (note) {
  const banner = `<p class="banner standalone-note">${note}</p>`;
  body = body.replace('<p id="status" class="status" role="status"></p>', (m) => `${banner}\n    ${m}`);
}

// </script> inside a string literal would end the inline script element early.
const data = JSON.stringify(stations).replace(/<\//g, "<\\/");

const parts = [
  `<style>\n${css}</style>`,
  body,
  `<script>window.HYDIO_STATIONS = ${data};</script>`,
  `<script>\n${js}</script>`,
];

const title = "Hydio — Armenian Radio";
let out;

if (fragment) {
  out = [`<title>${title}</title>`, ...parts].join("\n\n") + "\n";
} else {
  const head = html
    .match(/<head[^>]*>([\s\S]*)<\/head>/i)[1]
    // Drop references to files that no longer sit next to the HTML.
    .replace(/<link[^>]+rel=["'](stylesheet|manifest|apple-touch-icon|icon)["'][^>]*>\s*/gi, "")
    .trim();

  out =
    `<!doctype html>\n<html lang="en">\n<head>\n${head}\n\n${parts[0]}\n</head>\n<body>\n` +
    `${parts.slice(1).join("\n\n")}\n</body>\n</html>\n`;
}

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
const target = path.join(root, "dist", fragment ? "hydio-fragment.html" : "hydio-standalone.html");
fs.writeFileSync(target, out);

console.log(
  `wrote ${path.relative(root, target)} - ${(out.length / 1024).toFixed(1)} KB, ` +
    `${stations.stations.length} stations inlined`
);
