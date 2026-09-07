// browse.js — filterable inventory grid, priced live for the shopper's ZIP.

import { MAKES, BODIES, FUELS } from '../data/vehicles.js';
import { SORTS, TERMS, MILEAGE_OPTIONS, CREDIT_TIERS } from '../lib/pricing.js';
import { esc, money, moneyCents, num, mileageLabel } from '../lib/format.js';
import { vehicleCard, zipGate, pageHead } from '../ui/components.js';
import { setFilters, setConfig, resetFilters } from '../lib/store.js';

const DOWN_STEPS = [0, 1000, 2500, 4000, 6000];

function matches(v, q, f) {
  if (f.bodies.length && !f.bodies.includes(v.body)) return false;
  if (f.makes.length && !f.makes.includes(v.make)) return false;
  if (f.fuels.length && !f.fuels.includes(v.fuel)) return false;
  if (f.maxDaily != null && q.dailyRate > f.maxDaily) return false;
  if (f.search) {
    const hay = `${v.year} ${v.make} ${v.model} ${v.trim} ${v.segment} ${v.body}`.toLowerCase();
    if (!f.search.toLowerCase().split(/\s+/).every((word) => hay.includes(word))) return false;
  }
  return true;
}

/** Count how many results a facet value would return, ignoring that facet itself. */
function facetCounts(priced, filters, key, values) {
  const others = { ...filters, [key]: [] };
  const counts = new Map(values.map((val) => [val, 0]));
  for (const { v, q } of priced) {
    if (!matches(v, q, others)) continue;
    const val = key === 'makes' ? v.make : key === 'bodies' ? v.body : v.fuel;
    if (counts.has(val)) counts.set(val, counts.get(val) + 1);
  }
  return counts;
}

function checkList(name, options, selected, counts) {
  return options
    .map(({ id, label }) => `
      <label class="check">
        <input type="checkbox" data-facet="${name}" value="${esc(id)}" ${selected.includes(id) ? 'checked' : ''} />
        <span>${esc(label)}</span>
        <span class="count">${counts.get(id) ?? 0}</span>
      </label>`)
    .join('');
}

export function render(ctx) {
  const { zip, state, priced } = ctx;
  const f = state.filters;
  const cfg = state.config;

  if (!zip) {
    return { html: `<div class="shell page">${pageHead('Browse leases', 'Inventory priced for your market.')}${zipGate()}</div>` };
  }

  const results = priced.filter(({ v, q }) => matches(v, q, f));
  const sort = SORTS.find((s) => s.id === f.sort) ?? SORTS[0];
  results.sort(sort.cmp);

  const rates = priced.map(({ q }) => q.dailyRate);
  const rateCeiling = Math.ceil(Math.max(...rates) / 5) * 5;
  const rateFloor = Math.floor(Math.min(...rates));
  const maxDaily = f.maxDaily ?? rateCeiling;

  const bodyCounts = facetCounts(priced, f, 'bodies', BODIES.map((b) => b.id));
  const makeCounts = facetCounts(priced, f, 'makes', MAKES);
  const fuelCounts = facetCounts(priced, f, 'fuels', FUELS.map((x) => x.id));

  const activeCount =
    f.bodies.length + f.makes.length + f.fuels.length + (f.maxDaily != null ? 1 : 0) + (f.search ? 1 : 0);

  return {
    html: `
<div class="shell page">
  ${pageHead(
    'Browse leases',
    `Every payment below is quoted for <b>${esc(zip.zip)}</b> — ${esc(zip.market)} — at ${cfg.term} months,
     ${mileageLabel(cfg.milesPerYear)}, ${money(cfg.down)} down.`,
  )}

  <div class="browse-layout">
    <aside class="filters" aria-label="Filters">
      <div class="filter-group">
        <h4>Search</h4>
        <label class="field" style="margin:0">
          <span class="sr-only">Search models</span>
          <input type="text" id="filter-search" placeholder="Model, make, segment…" value="${esc(f.search)}" />
        </label>
      </div>

      <div class="filter-group">
        <h4>Your terms</h4>
        <div class="config-label"><span>Term</span><b>${cfg.term} months</b></div>
        <div class="segmented" role="group" aria-label="Lease term">
          ${TERMS.map((t) => `<button type="button" data-config="term" data-value="${t}" aria-pressed="${cfg.term === t}">${t}</button>`).join('')}
        </div>
        <div class="config-label" style="margin-top:0.75rem"><span>Miles per year</span></div>
        <div class="segmented" role="group" aria-label="Annual mileage">
          ${MILEAGE_OPTIONS.map((m) => `<button type="button" data-config="milesPerYear" data-value="${m}" aria-pressed="${cfg.milesPerYear === m}">${m / 1000}k</button>`).join('')}
        </div>
        <div class="config-label" style="margin-top:0.75rem"><span>Down payment</span><b>${money(cfg.down)}</b></div>
        <div class="segmented" role="group" aria-label="Down payment">
          ${DOWN_STEPS.map((d) => `<button type="button" data-config="down" data-value="${d}" aria-pressed="${cfg.down === d}">${d === 0 ? '0' : `${d / 1000}k`}</button>`).join('')}
        </div>
        <div class="config-label" style="margin-top:0.75rem"><span>Credit tier</span></div>
        <select id="filter-credit" class="field" style="width:100%;padding:0.5rem 0.6rem;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-elevated);color:var(--text);font:inherit">
          ${CREDIT_TIERS.map((t) => `<option value="${t.id}" ${cfg.creditTier === t.id ? 'selected' : ''}>${esc(t.label)} — ${esc(t.range)}</option>`).join('')}
        </select>
      </div>

      <div class="filter-group">
        <h4>Max daily rate</h4>
        <div class="config-label"><span>Up to</span><b>${moneyCents(maxDaily)}/day</b></div>
        <input type="range" id="filter-daily" min="${rateFloor}" max="${rateCeiling}" step="1" value="${maxDaily}" />
        <div class="spec-row" style="justify-content:space-between">
          <span>${moneyCents(rateFloor)}</span><span>${moneyCents(rateCeiling)}</span>
        </div>
      </div>

      <div class="filter-group">
        <h4>Body style</h4>
        <div class="check-list">${checkList('bodies', BODIES, f.bodies, bodyCounts)}</div>
      </div>

      <div class="filter-group">
        <h4>Fuel</h4>
        <div class="check-list">${checkList('fuels', FUELS, f.fuels, fuelCounts)}</div>
      </div>

      <div class="filter-group">
        <h4>Make</h4>
        <div class="check-list">${checkList('makes', MAKES.map((m) => ({ id: m, label: m })), f.makes, makeCounts)}</div>
      </div>

      ${activeCount ? '<div class="filter-group"><button type="button" class="btn ghost" id="clear-filters">Clear all filters</button></div>' : ''}
    </aside>

    <div>
      <div class="results-bar">
        <p class="muted" style="margin:0">
          <b>${num(results.length)}</b> of ${num(priced.length)} models
          ${activeCount ? `· ${activeCount} filter${activeCount === 1 ? '' : 's'} applied` : ''}
        </p>
        <label class="spec-row" style="margin:0;gap:0.5rem">
          <span>Sort</span>
          <select id="sort-select">
            ${SORTS.map((s) => `<option value="${s.id}" ${f.sort === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
        </label>
      </div>

      ${results.length
        ? `<div class="grid grid-cards">${results.map(({ v, q }) => vehicleCard(v, q, state)).join('')}</div>`
        : `<div class="empty">
             <h3>No vehicles match those filters</h3>
             <p>Loosen the daily-rate ceiling or clear a facet to see more.</p>
             <button type="button" class="btn primary" id="clear-filters-empty">Clear filters</button>
           </div>`}
    </div>
  </div>
</div>`,

    mount(root) {
      root.querySelectorAll('[data-facet]').forEach((input) => {
        input.addEventListener('change', () => {
          const key = input.dataset.facet;
          const current = new Set(state.filters[key]);
          if (input.checked) current.add(input.value);
          else current.delete(input.value);
          setFilters({ [key]: [...current] });
        });
      });

      root.querySelectorAll('[data-config]').forEach((btn) => {
        btn.addEventListener('click', () => {
          setConfig({ [btn.dataset.config]: Number(btn.dataset.value) });
        });
      });

      root.querySelector('#filter-credit')?.addEventListener('change', (e) => {
        setConfig({ creditTier: e.target.value });
      });

      root.querySelector('#sort-select')?.addEventListener('change', (e) => {
        setFilters({ sort: e.target.value });
      });

      const daily = root.querySelector('#filter-daily');
      daily?.addEventListener('change', () => {
        const value = Number(daily.value);
        setFilters({ maxDaily: value >= rateCeiling ? null : value });
      });

      const search = root.querySelector('#filter-search');
      if (search) {
        let timer;
        search.addEventListener('input', () => {
          clearTimeout(timer);
          timer = setTimeout(() => setFilters({ search: search.value.trim() }), 220);
        });
      }

      root.querySelector('#clear-filters')?.addEventListener('click', resetFilters);
      root.querySelector('#clear-filters-empty')?.addEventListener('click', resetFilters);
    },

    /** Keep the caret in the search box across the re-render a keystroke triggers. */
    focusHint: '#filter-search',
  };
}
