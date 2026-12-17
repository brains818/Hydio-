// compare.js — side-by-side of up to three configured leases.

import { vehicleById } from '../data/vehicles.js';
import { quote } from '../lib/pricing.js';
import { esc, money, moneyCents, num, pct, mf, mileageLabel } from '../lib/format.js';
import { vehicleArt } from '../lib/art.js';
import { zipGate, pageHead, vehicleTitle, fuelLabel } from '../ui/components.js';
import { clearCompare, MAX_COMPARE } from '../lib/store.js';
import { DEAL_KIND_LABEL } from '../data/dealers.js';

// `best: 'low' | 'high' | null` marks which direction wins for that row.
const ROWS = [
  { label: 'Monthly payment', best: 'low', get: (q) => q.monthlyPayment, fmt: money },
  { label: 'Due at signing', best: 'low', get: (q) => q.driveOff, fmt: money },
  { label: 'Cash up front', best: 'low', get: (q) => q.down, fmt: money },
  { label: 'Total cost of lease', best: 'low', get: (q) => q.totalCost, fmt: money },
  { label: 'Cost per included mile', best: 'low', get: (q) => q.costPerMile, fmt: moneyCents },
  { label: 'MSRP', best: null, get: (q) => q.msrp, fmt: money },
  { label: 'Selling price', best: null, get: (q) => q.sellingPrice, fmt: money },
  { label: 'Discount off MSRP', best: 'high', get: (q) => q.discount, fmt: money },
  { label: 'Lease cash applied', best: 'high', get: (q) => q.incentives, fmt: money },
  { label: 'Residual value', best: 'high', get: (q) => q.residualValue, fmt: money },
  { label: 'Residual percent', best: 'high', get: (q) => q.residualPct, fmt: (n) => pct(n) },
  { label: 'Money factor', best: 'low', get: (q) => q.moneyFactor, fmt: mf },
  { label: 'Equivalent APR', best: 'low', get: (q) => q.apr, fmt: (n) => `${n.toFixed(2)}%` },
  { label: 'Delivering dealer', best: null, get: (q) => q.dealer.name, fmt: (x) => x },
  { label: 'Offer', best: null, get: (q) => DEAL_KIND_LABEL[q.dealer.kind], fmt: (x) => x },
  { label: 'Dealer distance', best: 'low', get: (q) => q.dealer.distanceMi, fmt: (n) => `${n} mi` },
  { label: 'Units within 25 mi', best: 'high', get: (q) => q.stock.local, fmt: num },
  { label: 'Delivery estimate', best: 'low', get: (q) => q.stock.etaDays, fmt: (n) => `${n} days` },
];

const SPEC_ROWS = [
  { label: 'Horsepower', get: (v) => `${num(v.hp)} hp` },
  { label: '0–60 mph', get: (v) => `${v.zeroToSixty.toFixed(1)} sec` },
  { label: 'Efficiency', get: (v) => `${num(v.econ)} ${v.econUnit}` },
  { label: 'Drivetrain', get: (v) => v.drivetrain },
  { label: 'Seats', get: (v) => String(v.seats) },
  { label: 'Cargo', get: (v) => `${v.cargo} cu ft` },
  { label: 'Fuel', get: (v) => fuelLabel(v.fuel) },
];

export function render(ctx) {
  const { zip, state, dateKey } = ctx;

  if (!zip) {
    return { html: `<div class="shell page">${pageHead('Compare leases')}${zipGate()}</div>` };
  }

  const entries = state.compare
    .map((id) => vehicleById(id))
    .filter(Boolean)
    .map((v) => ({ v, q: quote(v, zip, state.config, dateKey) }));

  if (!entries.length) {
    return {
      html: `
<div class="shell page">
  ${pageHead('Compare leases', `Line up to ${MAX_COMPARE} vehicles side by side on the numbers that matter.`)}
  <div class="empty">
    <h3>Nothing to compare yet</h3>
    <p>Add vehicles from the inventory grid with the compare button on each card.</p>
    <a class="btn primary" href="#/browse">Browse inventory</a>
  </div>
</div>`,
    };
  }

  const bestIndex = (row) => {
    if (!row.best) return -1;
    const values = entries.map((e) => row.get(e.q));
    const target = row.best === 'low' ? Math.min(...values) : Math.max(...values);
    return values.every((x) => x === target) ? -1 : values.indexOf(target);
  };

  const headCells = entries
    .map(
      ({ v, q }) => `
      <td>
        <div style="background:var(--bg-sunken);border-radius:var(--radius);padding:0.25rem 0.5rem">
          ${vehicleArt(v, q.color[1])}
        </div>
        <h3 style="margin:0.6rem 0 0;font-size:0.98rem"><a href="#/vehicle/${esc(v.id)}">${esc(vehicleTitle(v))}</a></h3>
        <div class="faint">${esc(v.trim)}</div>
        <button type="button" class="btn sm ghost" data-action="compare" data-id="${esc(v.id)}" style="margin-top:0.4rem">Remove</button>
      </td>`,
    )
    .join('');

  const priceRows = ROWS.map((row) => {
    const winner = bestIndex(row);
    const cells = entries
      .map(({ q }, i) => `<td class="${i === winner ? 'best' : ''}">${row.fmt(row.get(q))}</td>`)
      .join('');
    return `<tr><th scope="row">${esc(row.label)}</th>${cells}</tr>`;
  }).join('');

  const specRows = SPEC_ROWS.map(
    (row) => `<tr><th scope="row">${esc(row.label)}</th>${entries.map(({ v }) => `<td>${esc(row.get(v))}</td>`).join('')}</tr>`,
  ).join('');

  return {
    html: `
<div class="shell page">
  ${pageHead(
    'Compare leases',
    `Quoted for <b>${esc(zip.zip)}</b> at ${state.config.term} months, ${mileageLabel(state.config.milesPerYear)},
     ${state.config.downMode === 'dealer' ? 'each store\u2019s advertised offer' :
       state.config.downMode === 'zero' ? 'nothing down' : `${money(state.config.customDown)} down`}.
     Green marks the better number in each row.`,
  )}

  <div class="table-wrap" style="margin-bottom:1rem">
    <table class="compare-table">
      <thead><tr><th></th>${headCells}</tr></thead>
      <tbody>
        <tr><th colspan="${entries.length + 1}" style="background:var(--bg-sunken)">Lease economics</th></tr>
        ${priceRows}
        <tr><th colspan="${entries.length + 1}" style="background:var(--bg-sunken)">Vehicle</th></tr>
        ${specRows}
      </tbody>
    </table>
  </div>

  <div style="display:flex;gap:0.6rem;flex-wrap:wrap">
    <a class="btn primary" href="#/browse">Add another vehicle</a>
    <button type="button" class="btn ghost" id="clear-compare">Clear comparison</button>
  </div>
</div>`,

    mount(root) {
      root.querySelector('#clear-compare')?.addEventListener('click', clearCompare);
    },
  };
}
