// app.js — bootstrap: theme, ZIP capture, routing, and the render loop.

import { VEHICLES } from './data/vehicles.js';
import { lookupZip, isValidZip, SAMPLE_ZIPS, SERVICE_AREA } from './data/geo.js';
import { quote } from './lib/pricing.js';
import { boardWithTrend, rateDateKey, msUntilRefresh, formatCountdown } from './lib/rates.js';
import { money, esc, longDate } from './lib/format.js';
import * as store from './lib/store.js';
import { route, setNotFound, start, resolve, navigate, afterRender } from './lib/router.js';

import * as home from './views/home.js';
import * as browse from './views/browse.js';
import * as vehicle from './views/vehicle.js';
import * as compare from './views/compare.js';
import * as garage from './views/garage.js';
import * as ratesView from './views/rates.js';
import * as reserve from './views/reserve.js';
import * as howItWorks from './views/how-it-works.js';

const main = document.getElementById('main');
const toasts = document.getElementById('toasts');
const zipDialog = document.getElementById('zip-dialog');

let currentView = null;

// ---------------------------------------------------------------- context

/** Everything a view needs: shopper state, resolved ZIP, today's board, quotes. */
function buildContext() {
  const state = store.getState();
  const zip = store.currentZip();
  const dateKey = rateDateKey();
  const board = boardWithTrend(dateKey);
  const priced = zip
    ? VEHICLES.map((v) => ({ v, q: quote(v, zip, state.config, dateKey) }))
    : [];
  return { state, zip, dateKey, board, priced };
}

// ------------------------------------------------------------------ chrome

function applyTheme() {
  const { theme } = store.getState();
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

function paintHeader(ctx) {
  const zipLabel = document.getElementById('zip-chip-label');
  zipLabel.textContent = ctx.zip ? `${ctx.zip.zip} · ${ctx.zip.city}` : 'Set ZIP';
  document.getElementById('zip-chip').title = ctx.zip
    ? `Quoting for ${ctx.zip.market}`
    : 'Set your ZIP code to see rates';

  const compareCount = document.getElementById('compare-count');
  compareCount.textContent = ctx.state.compare.length;
  compareCount.hidden = ctx.state.compare.length === 0;

  const savedCount = document.getElementById('saved-count');
  savedCount.textContent = ctx.state.saved.length;
  savedCount.hidden = ctx.state.saved.length === 0;
}

function paintTicker(ctx) {
  const { board, zip, priced } = ctx;
  const trendClass = board.indexChange > 0 ? 'up' : board.indexChange < 0 ? 'down' : 'flat';
  const arrow = board.indexChange > 0 ? '▲' : board.indexChange < 0 ? '▼' : '■';
  const cheapest = priced.length
    ? priced.reduce((best, cur) => (cur.q.monthlyPayment < best.q.monthlyPayment ? cur : best))
    : null;
  const zeroDown = priced.filter(({ q }) => q.dealer.kind === 'signAndDrive').length;

  document.getElementById('rate-ticker').innerHTML = `
<div class="ticker-inner">
  <span class="ticker-item"><span class="live-dot"></span> Board ${esc(longDate(board.dateKey))}</span>
  <span class="ticker-item">Market index <b>${board.index.toFixed(2)}</b>
    <span class="trend ${trendClass}">${arrow} ${Math.abs(board.indexChange).toFixed(2)}</span></span>
  <span class="ticker-item">Money factors
    <b>${board.mfChangeBps === 0 ? 'flat' : `${board.mfChangeBps > 0 ? '+' : ''}${board.mfChangeBps} bps`}</b></span>
  <span class="ticker-item">Lease cash <b>${Math.round(board.incentiveMult * 100)}%</b> of program</span>
  ${cheapest
    ? `<span class="ticker-item">Lowest today
         <b><a href="#/vehicle/${esc(cheapest.v.id)}">${esc(cheapest.v.make)} ${esc(cheapest.v.model)}</a>
         ${money(cheapest.q.monthlyPayment)}/mo</b></span>
       <span class="ticker-item">$0-down offers <b>${zeroDown}</b></span>`
    : ''}
  ${zip ? `<span class="ticker-item">${esc(zip.market)}</span>` : ''}
  <span class="ticker-item">Refreshes in <b id="ticker-countdown">${formatCountdown(msUntilRefresh())}</b></span>
</div>`;
}

function markNav(path) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const target = link.dataset.nav;
    const active = path === target || (target !== '/' && path.startsWith(target));
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toasts.append(el);
  setTimeout(() => el.remove(), 3200);
}

// ------------------------------------------------------------- render loop

/** Keep the caret where the shopper left it across a state-driven re-render. */
function captureFocus() {
  const el = document.activeElement;
  if (!el || !main.contains(el) || !el.id) return null;
  return {
    id: el.id,
    start: el.selectionStart ?? null,
    end: el.selectionEnd ?? null,
  };
}

function restoreFocus(snapshot) {
  if (!snapshot) return;
  const el = main.querySelector(`#${CSS.escape(snapshot.id)}`);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (snapshot.start != null && typeof el.setSelectionRange === 'function') {
    try {
      el.setSelectionRange(snapshot.start, snapshot.end);
    } catch {
      /* setSelectionRange throws on input types that don't support it */
    }
  }
}

function paintView(viewFn, params) {
  const ctx = buildContext();
  const focus = captureFocus();

  currentView = viewFn(ctx, params ?? {});
  main.innerHTML = currentView.html;
  currentView.mount?.(main);

  paintHeader(ctx);
  paintTicker(ctx);
  restoreFocus(focus);
}

let pending = null;
function scheduleRerender() {
  if (pending) return;
  pending = requestAnimationFrame(() => {
    pending = null;
    applyTheme();
    resolve();
  });
}

// ---------------------------------------------------------------- ZIP flow

function openZipDialog() {
  const input = document.getElementById('zip-input');
  const error = document.getElementById('zip-error');
  input.value = store.getState().zip;
  error.hidden = true;
  zipDialog.showModal();
  input.focus();
  input.select();
}

function commitZip(value) {
  const clean = String(value).trim();
  const error = document.getElementById('zip-error');
  if (!isValidZip(clean)) {
    error.textContent = 'Enter a 5-digit ZIP code.';
    error.hidden = false;
    return false;
  }
  const resolved = lookupZip(clean);
  if (!resolved) {
    error.textContent =
      `${clean} is outside our service area. We deliver across Southern California — `
      + `${SERVICE_AREA.counties.slice(0, -1).join(', ')} and ${SERVICE_AREA.counties.at(-1)} counties.`;
    error.hidden = false;
    return false;
  }
  store.setZip(clean);
  toast(`Rates now quoted for ${resolved.market}.`);
  return true;
}

function setupZipDialog() {
  document.getElementById('sample-zips').innerHTML = SAMPLE_ZIPS.map(
    (z) => `<button type="button" class="chip-btn" data-sample-zip="${z}">${z}</button>`,
  ).join('');

  document.getElementById('zip-form').addEventListener('submit', (event) => {
    const value = document.getElementById('zip-input').value;
    if (!commitZip(value)) event.preventDefault();
  });

  document.getElementById('zip-cancel').addEventListener('click', () => zipDialog.close());

  document.getElementById('sample-zips').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sample-zip]');
    if (!btn) return;
    if (commitZip(btn.dataset.sampleZip)) zipDialog.close();
  });

  document.getElementById('zip-chip').addEventListener('click', openZipDialog);
}

// -------------------------------------------------------- global handlers

function setupDelegatedActions() {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;
    const { action, id, zip } = trigger.dataset;

    if (action === 'save') {
      event.preventDefault();
      store.toggleSaved(id);
      toast(store.getState().saved.includes(id) ? 'Saved to your garage.' : 'Removed from your garage.');
    }

    if (action === 'compare') {
      event.preventDefault();
      const result = store.toggleCompare(id);
      if (result === 'full') toast(`Compare holds ${store.MAX_COMPARE} vehicles — remove one first.`);
      else toast(result === 'added' ? 'Added to compare.' : 'Removed from compare.');
    }

    if (action === 'open-zip') {
      event.preventDefault();
      openZipDialog();
    }

    if (action === 'use-zip') {
      event.preventDefault();
      const error = document.getElementById('zip-error');
      error.hidden = true;
      if (commitZip(zip)) navigate('/browse');
    }
  });

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const order = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(store.getState().theme) + 1) % order.length];
    store.setTheme(next);
    toast(`Theme: ${next}`);
  });

  const navToggle = document.getElementById('nav-toggle');
  const nav = document.querySelector('.site-nav');
  navToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', () => {
    nav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
}

/** The ticker countdown ticks on its own so views don't have to re-render. */
function startCountdown() {
  setInterval(() => {
    const el = document.getElementById('ticker-countdown');
    if (el) el.textContent = formatCountdown(msUntilRefresh());
  }, 1000);

  // Roll the whole board over when the clock passes midnight.
  let today = rateDateKey();
  setInterval(() => {
    const now = rateDateKey();
    if (now !== today) {
      today = now;
      toast('New rate board published for today.');
      scheduleRerender();
    }
  }, 30_000);
}

// ------------------------------------------------------------------ routes

route('/', () => paintView(home.render));

route('/browse', ({ query }) => {
  // Deep links like #/browse?body=suv seed the facet, then drop the query.
  if (query.body) {
    const current = store.getState().filters.bodies;
    if (current.length !== 1 || current[0] !== query.body) {
      store.setFilters({ bodies: [query.body] });
    }
    history.replaceState(null, '', '#/browse');
  }
  paintView(browse.render);
});

route('/vehicle/:id', (params) => paintView(vehicle.render, params));
route('/compare', () => paintView(compare.render));
route('/garage', () => paintView(garage.render));
route('/rates', () => paintView(ratesView.render));
route('/reserve/:id', (params) => paintView(reserve.render, params));
route('/reserved/:reference', (params) => paintView(reserve.renderConfirmation, params));
route('/how-it-works', () => paintView(howItWorks.render));

setNotFound(() => {
  main.innerHTML = `
<div class="shell page">
  <div class="empty">
    <h2>That page doesn't exist</h2>
    <p>Try the inventory grid — it's where the deals are.</p>
    <a class="btn primary" href="#/browse">Browse leases</a>
  </div>
</div>`;
  const ctx = buildContext();
  paintHeader(ctx);
  paintTicker(ctx);
});

// -------------------------------------------------------------- bootstrap

applyTheme();
setupZipDialog();
setupDelegatedActions();
store.subscribe(scheduleRerender);
window.addEventListener('hashchange', () => {
  markNav(window.location.hash.replace(/^#/, '').split('?')[0]);
  window.scrollTo({ top: 0, behavior: 'auto' });
});

afterRender((path) => markNav(path));

start();
startCountdown();

// Deep-linking straight to a priced page without a ZIP set is a dead end —
// open the dialog rather than showing an empty gate.
if (!store.currentZip() && !['', '#/'].includes(window.location.hash)) {
  openZipDialog();
}
