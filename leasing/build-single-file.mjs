// build-single-file.mjs — bundle the app into one self-contained HTML file.
//
//   node leasing/build-single-file.mjs [outfile]
//
// The app runs directly from `leasing/index.html` over any static server. This
// script exists for hosts that serve exactly one file (a published artifact, an
// email attachment, a USB stick): it inlines the stylesheet and folds every ES
// module into a single script.
//
// Each module is wrapped in its own function scope and returned as an exports
// object, so no identifier is ever renamed and two modules are free to export
// the same name — every view exports `render`, for instance. Modules are
// evaluated in dependency order; the graph is acyclic.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve as resolvePath, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const ENTRY = resolvePath(ROOT, 'js/app.js');

const IMPORT_NAMED = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm;
const IMPORT_NS = /^import\s*\*\s*as\s*(\w+)\s*from\s*['"]([^'"]+)['"];?\s*$/gm;
const EXPORT_DECL = /^export\s+(const|let|function|class)\s+/gm;
const EXPORT_LIST = /^export\s*\{([^}]*)\};?\s*$/gm;

const modules = new Map(); // absolute path -> { id, source, deps, exports }

/** Read a module, note its dependencies, and recurse into them (depth first). */
async function collect(path) {
  if (modules.has(path)) return;
  const source = await readFile(path, 'utf8');
  const deps = new Set();

  for (const re of [IMPORT_NAMED, IMPORT_NS]) {
    re.lastIndex = 0;
    for (const match of source.matchAll(re)) {
      const spec = match[re === IMPORT_NAMED ? 2 : 2];
      if (!spec.startsWith('.')) {
        throw new Error(`${path}: bare import "${spec}" — this bundler only handles relative paths`);
      }
      deps.add(resolvePath(dirname(path), spec));
    }
  }

  modules.set(path, { id: relative(ROOT, path), source, deps: [...deps] });
  for (const dep of deps) await collect(dep);
}

/** Depth-first topological sort: dependencies are emitted before dependents. */
function order() {
  const sorted = [];
  const state = new Map(); // path -> 'visiting' | 'done'

  const visit = (path, trail) => {
    if (state.get(path) === 'done') return;
    if (state.get(path) === 'visiting') {
      throw new Error(`import cycle: ${[...trail, path].map((p) => relative(ROOT, p)).join(' -> ')}`);
    }
    state.set(path, 'visiting');
    for (const dep of modules.get(path).deps) visit(dep, [...trail, path]);
    state.set(path, 'done');
    sorted.push(path);
  };

  visit(ENTRY, []);
  return sorted;
}

/** Rewrite one module's import/export syntax into plain function-scoped code. */
function transform(path, source) {
  const names = new Set();
  const resolveDep = (spec) => JSON.stringify(relative(ROOT, resolvePath(dirname(path), spec)));

  let out = source
    .replace(IMPORT_NAMED, (_, bindings, spec) => `const {${bindings}} = __require(${resolveDep(spec)});`)
    .replace(IMPORT_NS, (_, alias, spec) => `const ${alias} = __require(${resolveDep(spec)});`);

  // `export const X = …` / `export function f() {}` -> keep the declaration,
  // remember the name so it lands in the exports object.
  out = out.replace(/^export\s+(?:const|let)\s+([A-Za-z_$][\w$]*)/gm, (_, name) => {
    names.add(name);
    return `const ${name}`;
  });
  out = out.replace(/^export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm, (match, name) => {
    names.add(name);
    return match.replace(/^export\s+/, '');
  });

  // `export { a, b };` -> drop the statement, remember the names.
  out = out.replace(EXPORT_LIST, (_, list) => {
    list.split(',').map((s) => s.trim()).filter(Boolean).forEach((n) => names.add(n));
    return '';
  });

  const leftover = out.match(EXPORT_DECL);
  if (leftover) throw new Error(`${path}: unhandled export form near "${leftover[0].trim()}"`);
  if (/^\s*export\s+default/m.test(out)) throw new Error(`${path}: default exports are not supported`);

  return { code: out, names: [...names] };
}

function bundle(sorted) {
  const parts = sorted.map((path) => {
    const { id, source } = modules.get(path);
    const { code, names } = transform(path, source);
    return `
// ${'='.repeat(72)}
// ${id}
// ${'='.repeat(72)}
__define(${JSON.stringify(id)}, () => {
${code}
return { ${names.join(', ')} };
});`;
  });

  return `
const __factories = new Map();
const __cache = new Map();
const __define = (id, factory) => __factories.set(id, factory);
const __require = (id) => {
  if (!__cache.has(id)) {
    const factory = __factories.get(id);
    if (!factory) throw new Error('module not bundled: ' + id);
    __cache.set(id, factory());
  }
  return __cache.get(id);
};
${parts.join('\n')}

__require(${JSON.stringify(relative(ROOT, ENTRY))});`;
}

/** Strip the multi-file page down to the markup, dropping <html>/<head> chrome. */
function pageBody(html) {
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!body) throw new Error('index.html: no <body> found');
  return body[1]
    .replace(/^\s*<script[^>]*type="module"[^>]*><\/script>\s*$/gm, '')
    .trim();
}

const [, , outArg] = process.argv;
const outFile = resolvePath(process.cwd(), outArg ?? 'dist/brokerlease.html');

await collect(ENTRY);
const sorted = order();

const html = await readFile(resolvePath(ROOT, 'index.html'), 'utf8');
const css = await readFile(resolvePath(ROOT, 'assets/app.css'), 'utf8');
const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim() ?? 'BrokerLease';

// Artifact hosts wrap the file in their own doctype/head/body, so emit the page
// content only: title, styles, markup, script.
const single = `<title>${title}</title>
<style>
${css}
</style>

${pageBody(html)}

<script type="module">
${bundle(sorted)}
</script>
`;

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, single, 'utf8');

const kb = (Buffer.byteLength(single) / 1024).toFixed(1);
console.log(`${outFile}  —  ${sorted.length} modules, ${kb} KB`);
console.log(sorted.map((p) => `  ${relative(ROOT, p)}`).join('\n'));
