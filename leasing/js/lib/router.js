// router.js — tiny hash router. No dependencies, no build step.

const routes = [];
let notFound = () => '<p>Not found.</p>';
let onRender = null;

/**
 * @param {string} pattern e.g. "/vehicle/:id"
 * @param {(params: object) => void} handler
 */
export function route(pattern, handler) {
  const keys = [];
  const regex = new RegExp(
    `^${pattern
      .replace(/\/$/, '')
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\/:(\w+)/g, (_, key) => {
        keys.push(key);
        return '/([^/]+)';
      })}/?$`,
  );
  routes.push({ regex, keys, handler });
}

export function setNotFound(handler) {
  notFound = handler;
}

export function afterRender(fn) {
  onRender = fn;
}

export function currentPath() {
  const hash = window.location.hash.replace(/^#/, '');
  return hash.startsWith('/') ? hash : '/';
}

export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (window.location.hash === target) {
    resolve();
    return;
  }
  if (replace) window.location.replace(target);
  else window.location.hash = target;
}

export function resolve() {
  const path = currentPath().split('?')[0];
  const query = Object.fromEntries(new URLSearchParams(currentPath().split('?')[1] ?? ''));

  for (const { regex, keys, handler } of routes) {
    const match = path.match(regex);
    if (!match) continue;
    const params = {};
    keys.forEach((key, i) => {
      params[key] = decodeURIComponent(match[i + 1]);
    });
    handler({ ...params, query, path });
    if (onRender) onRender(path);
    return;
  }
  notFound({ path });
  if (onRender) onRender(path);
}

export function start() {
  window.addEventListener('hashchange', resolve);
  if (!window.location.hash) window.location.replace('#/');
  resolve();
}
