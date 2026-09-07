// vehicle.js — vehicle detail with a live lease configurator.

import { vehicleById } from '../data/vehicles.js';
import { lookupZip, SAMPLE_ZIPS, taxMethodLabel } from '../data/geo.js';
import { quote, TERMS, MILEAGE_OPTIONS, CREDIT_TIERS } from '../lib/pricing.js';
import { esc, money, moneyCents, num, pct, mf, mileageLabel, plural } from '../lib/format.js';
import { vehicleArt } from '../lib/art.js';
import { paymentLedger, fuelLabel, vehicleTitle, zipGate, pageHead } from '../ui/components.js';
import { setConfig, toggleSaved, toggleCompare } from '../lib/store.js';

function termChart(v, zip, cfg, dateKey) {
  const rows = TERMS.map((term) => ({ term, q: quote(v, zip, { ...cfg, term }, dateKey) }));
  const max = Math.max(...rows.map((r) => r.q.dailyRate));
  return rows
    .map(
      ({ term, q }) => `
      <div class="term-row ${term === cfg.term ? 'selected' : ''}">
        <span>${term} months</span>
        <span class="term-bar"><i style="width:${(q.dailyRate / max) * 100}%"></i></span>
        <span class="mono">${moneyCents(q.dailyRate)}/day</span>
      </div>`,
    )
    .join('');
}

function marketComparison(v, currentZip, cfg, dateKey) {
  const others = SAMPLE_ZIPS.filter((z) => z !== currentZip.zip)
    .slice(0, 4)
    .map((z) => lookupZip(z))
    .filter(Boolean);
  const here = quote(v, currentZip, cfg, dateKey);

  const rows = others
    .map((z) => {
      const q = quote(v, z, cfg, dateKey);
      const delta = q.dailyRate - here.dailyRate;
      const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
      const cls = delta > 0 ? 'trend up' : delta < 0 ? 'trend down' : 'trend flat';
      return `
      <tr>
        <td>${esc(z.market)}<div class="faint">${esc(z.zip)} · ${esc(taxMethodLabel(z.tax.method))}</div></td>
        <td class="num">${moneyCents(q.dailyRate)}</td>
        <td class="num">${money(q.monthlyPayment)}</td>
        <td class="num">${money(q.driveOff)}</td>
        <td class="num"><span class="${cls}">${sign}${moneyCents(Math.abs(delta)).replace('$', '$')}</span></td>
      </tr>`;
    })
    .join('');

  return `
<div class="table-wrap">
  <table class="data">
    <thead>
      <tr>
        <th>Market</th><th class="num">Daily</th><th class="num">Monthly</th>
        <th class="num">Due at signing</th><th class="num">vs. ${esc(currentZip.zip)}</th>
      </tr>
    </thead>
    <tbody>
      <tr style="background:var(--accent-soft)">
        <td><b>${esc(currentZip.market)}</b><div class="faint">${esc(currentZip.zip)} · ${esc(taxMethodLabel(currentZip.tax.method))}</div></td>
        <td class="num"><b>${moneyCents(here.dailyRate)}</b></td>
        <td class="num"><b>${money(here.monthlyPayment)}</b></td>
        <td class="num"><b>${money(here.driveOff)}</b></td>
        <td class="num">—</td>
      </tr>
      ${rows}
    </tbody>
  </table>
</div>`;
}

export function render(ctx, params) {
  const v = vehicleById(params.id);
  if (!v) {
    return {
      html: `<div class="shell page"><div class="empty"><h2>We don't carry that model</h2>
             <a class="btn primary" href="#/browse">Back to inventory</a></div></div>`,
    };
  }

  const { zip, state, dateKey } = ctx;
  if (!zip) {
    return {
      html: `<div class="shell page">${pageHead(vehicleTitle(v), esc(v.trim))}${zipGate('Enter a ZIP to price this vehicle')}</div>`,
    };
  }

  const cfg = state.config;
  const q = quote(v, zip, cfg, dateKey);
  const isSaved = state.saved.includes(v.id);
  const inCompare = state.compare.includes(v.id);
  const rangeLabel = v.econUnit.startsWith('miles') ? 'Range' : 'Fuel economy';

  return {
    html: `
<div class="shell page">
  <div class="breadcrumb"><a href="#/browse">Inventory</a> › ${esc(v.segment)} › ${esc(vehicleTitle(v))}</div>

  <div class="detail-layout">
    <div>
      <h1 style="margin-bottom:0.15rem">${esc(vehicleTitle(v))}</h1>
      <p class="muted" style="font-size:1.02rem">${esc(v.trim)} · ${esc(v.segment)}</p>

      <div class="detail-media">
        ${vehicleArt(v, q.color[1], { ariaLabel: `${vehicleTitle(v)} in ${q.color[0]}` })}
      </div>
      <div class="config-label" style="margin-top:0.9rem"><span>Exterior colour</span><b>${esc(q.color[0])}</b></div>
      <div class="color-swatches" role="group" aria-label="Exterior colour">
        ${v.colors
          .map(
            (c, i) => `<button type="button" class="swatch" style="background:${esc(c[1])}"
                  data-color="${i}" aria-pressed="${i === cfg.colorIndex}" title="${esc(c[0])}">
                  <span class="sr-only">${esc(c[0])}</span></button>`,
          )
          .join('')}
      </div>

      <section class="section" style="padding-top:2rem">
        <h2>Specifications</h2>
        <dl class="stat-tiles">
          <div class="tile"><dt>Horsepower</dt><dd>${num(v.hp)}<small> hp</small></dd></div>
          <div class="tile"><dt>0–60 mph</dt><dd>${v.zeroToSixty.toFixed(1)}<small> sec</small></dd></div>
          <div class="tile"><dt>${esc(rangeLabel)}</dt><dd>${num(v.econ)}<small> ${esc(v.econUnit.replace('miles of ', '').replace(' combined', ''))}</small></dd></div>
          <div class="tile"><dt>Drivetrain</dt><dd style="font-size:1rem">${esc(v.drivetrain)}</dd></div>
          <div class="tile"><dt>Seats</dt><dd>${v.seats}</dd></div>
          <div class="tile"><dt>Cargo</dt><dd>${v.cargo}<small> cu ft</small></dd></div>
          <div class="tile"><dt>Fuel</dt><dd style="font-size:1rem">${esc(fuelLabel(v.fuel))}</dd></div>
          <div class="tile"><dt>MSRP</dt><dd>${money(v.msrp)}</dd></div>
        </dl>
      </section>

      <section class="section" style="padding-top:2rem">
        <h2>Included on this trim</h2>
        <ul class="feature-list">
          ${v.features.map((feature) => `<li>${esc(feature)}</li>`).join('')}
        </ul>
      </section>

      <section class="section" style="padding-top:2rem">
        <h2>Term comparison</h2>
        <p class="muted">All-in daily rate at ${mileageLabel(cfg.milesPerYear)} and ${money(cfg.down)} down.</p>
        <div class="term-chart">${termChart(v, zip, cfg, dateKey)}</div>
      </section>

      <section class="section" style="padding-top:2rem">
        <h2>The same car in other markets</h2>
        <p class="muted">
          Identical configuration, identical day — only the ZIP changes. Tax method, fees, dealer
          supply and delivery do the rest.
        </p>
        ${marketComparison(v, zip, cfg, dateKey)}
      </section>

      <section class="section" style="padding-top:2rem">
        <h2>Payment detail</h2>
        ${paymentLedger(q, v)}
      </section>
    </div>

    <aside class="quote-panel">
      <div class="quote-head">
        <div class="faint">All-in daily rate · ${esc(zip.zip)}</div>
        <div class="quote-headline">
          <span class="big">${moneyCents(q.dailyRate)}</span>
          <span class="muted">per day</span>
        </div>
        <div class="rate-sub" style="margin-top:0.35rem">
          ${money(q.monthlyPayment)}/mo · ${money(q.driveOff)} due at signing
        </div>
        ${q.isHotDeal ? '<div class="notice warn" style="margin-top:0.75rem">Extra lease cash on this model today.</div>' : ''}
      </div>

      <div class="quote-body">
        <div class="config-block">
          <div class="config-label"><span>Term</span><b>${cfg.term} months</b></div>
          <div class="segmented" role="group" aria-label="Lease term">
            ${TERMS.map((t) => `<button type="button" data-config="term" data-value="${t}" aria-pressed="${cfg.term === t}">${t}</button>`).join('')}
          </div>
        </div>

        <div class="config-block">
          <div class="config-label"><span>Miles per year</span><b>${num(cfg.milesPerYear)}</b></div>
          <div class="segmented" role="group" aria-label="Annual mileage">
            ${MILEAGE_OPTIONS.map((m) => `<button type="button" data-config="milesPerYear" data-value="${m}" aria-pressed="${cfg.milesPerYear === m}">${m / 1000}k</button>`).join('')}
          </div>
        </div>

        <div class="config-block">
          <div class="config-label"><span>Cash down</span><b id="down-label">${money(cfg.down)}</b></div>
          <input type="range" id="down-range" min="0" max="8000" step="250" value="${cfg.down}" />
          <p class="faint" style="margin:0.25rem 0 0">
            Every ${money(1000)} down trims roughly ${moneyCents(1000 / cfg.term / 30.4375)} a day — but you lose it if the car is totalled.
          </p>
        </div>

        <div class="config-block">
          <div class="config-label"><span>Credit tier</span></div>
          <select id="credit-select" style="width:100%;padding:0.55rem 0.7rem;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-elevated);color:var(--text);font:inherit">
            ${CREDIT_TIERS.map((t) => `<option value="${t.id}" ${cfg.creditTier === t.id ? 'selected' : ''}>${esc(t.label)} — ${esc(t.range)}</option>`).join('')}
          </select>
        </div>

        <dl class="stat-tiles" style="margin-top:1rem">
          <div class="tile"><dt>Money factor</dt><dd style="font-size:1rem">${mf(q.moneyFactor)}<small> · ${q.apr.toFixed(2)}% APR</small></dd></div>
          <div class="tile"><dt>Residual</dt><dd style="font-size:1rem">${pct(q.residualPct)}<small> · ${money(q.residualValue)}</small></dd></div>
          <div class="tile"><dt>Miles included</dt><dd style="font-size:1rem">${num(q.milesIncluded)}</dd></div>
          <div class="tile"><dt>Cost per mile</dt><dd style="font-size:1rem">${moneyCents(q.costPerMile)}</dd></div>
        </dl>

        <div class="notice ${q.stock.inStock ? 'good' : 'info'}" style="margin-top:1rem">
          ${q.stock.inStock
            ? `${plural(q.stock.local, 'unit')} within 25 miles of ${esc(zip.zip)}, ${num(q.stock.regional)} in the region. Delivery in about ${q.stock.etaDays} days.`
            : `None in stock locally right now — we can source one from the ${num(q.stock.regional)} in the region, roughly ${q.stock.etaDays} days to your driveway.`}
        </div>

        <div style="display:grid;gap:0.5rem;margin-top:1rem">
          <a class="btn primary lg" href="#/reserve/${esc(v.id)}">Reserve this lease</a>
          <div style="display:flex;gap:0.5rem">
            <button type="button" class="btn ${isSaved ? 'active' : ''}" style="flex:1" data-action="save" data-id="${esc(v.id)}" aria-pressed="${isSaved}">
              ${isSaved ? 'Saved' : 'Save to garage'}
            </button>
            <button type="button" class="btn ${inCompare ? 'active' : ''}" style="flex:1" data-action="compare" data-id="${esc(v.id)}" aria-pressed="${inCompare}">
              ${inCompare ? 'In compare' : 'Compare'}
            </button>
          </div>
        </div>

        <p class="faint" style="margin:0.9rem 0 0">
          Quoted ${esc(dateKey)} for ${esc(zip.zip)}. ${esc(taxMethodLabel(q.taxMethod))} at ${pct(q.taxRate, 2)}.
          Estimate only — not a credit offer.
        </p>
      </div>
    </aside>
  </div>
</div>`,

    mount(root) {
      root.querySelectorAll('[data-config]').forEach((btn) => {
        btn.addEventListener('click', () => setConfig({ [btn.dataset.config]: Number(btn.dataset.value) }));
      });
      root.querySelectorAll('[data-color]').forEach((btn) => {
        btn.addEventListener('click', () => setConfig({ colorIndex: Number(btn.dataset.color) }));
      });
      root.querySelector('#credit-select')?.addEventListener('change', (e) => setConfig({ creditTier: e.target.value }));
      // Drag updates the label only; the quote recalculates once the drag ends,
      // so the whole panel isn't rebuilt on every pixel of movement.
      const down = root.querySelector('#down-range');
      const downLabel = root.querySelector('#down-label');
      down?.addEventListener('input', () => {
        if (downLabel) downLabel.textContent = money(Number(down.value));
      });
      down?.addEventListener('change', () => setConfig({ down: Number(down.value) }));
    },

    focusHint: '#down-range',
  };
}
