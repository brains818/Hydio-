// components.js — shared markup builders used across views.

import { esc, money, moneyCents, num, pct, mf, mileageLabel } from '../lib/format.js';
import { vehicleArt } from '../lib/art.js';
import { taxMethodLabel } from '../data/geo.js';

export function fuelLabel(fuel) {
  return { gas: 'Gas', hybrid: 'Hybrid', ev: 'Electric' }[fuel] ?? fuel;
}

export function vehicleTitle(v) {
  return `${v.year} ${v.make} ${v.model}`;
}

/** Card used on the home page and browse grid. */
export function vehicleCard(v, q, { saved = [], compare = [] } = {}) {
  const isSaved = saved.includes(v.id);
  const inCompare = compare.includes(v.id);
  const color = q.color;

  const badges = [
    q.isHotDeal ? '<span class="badge hot">Rate drop today</span>' : '',
    v.fuel === 'ev' ? '<span class="badge ev">Electric</span>' : '',
    q.stock.inStock
      ? `<span class="badge stock">${q.stock.local} within 25 mi</span>`
      : '<span class="badge">Locate &amp; deliver</span>',
  ].join('');

  return `
<article class="card interactive vehicle-card" data-vehicle="${esc(v.id)}">
  <a class="vehicle-card-media" href="#/vehicle/${esc(v.id)}" aria-label="View ${esc(vehicleTitle(v))}">
    <div class="badge-row">${badges}</div>
    ${vehicleArt(v, color[1])}
  </a>
  <div class="card-pad">
    <div class="card-title">
      <div>
        <h3><a href="#/vehicle/${esc(v.id)}">${esc(vehicleTitle(v))}</a></h3>
        <div class="trim">${esc(v.trim)}</div>
      </div>
      <div class="rate-block">
        <div class="rate-value">${moneyCents(q.dailyRate)}<small>/day</small></div>
        <div class="rate-sub">${money(q.monthlyPayment)}/mo · ${money(q.driveOff)} down</div>
      </div>
    </div>
    <div class="spec-row">
      <span>${esc(v.segment)}</span>
      <span>${esc(fuelLabel(v.fuel))}</span>
      <span>${num(v.econ)} ${esc(v.econUnit.split(' ')[0] === 'miles' ? 'mi range' : 'mpg')}</span>
      <span>${esc(v.drivetrain)}</span>
    </div>
  </div>
  <div class="card-actions">
    <a class="btn primary" href="#/vehicle/${esc(v.id)}">Build this lease</a>
    <button type="button" class="btn icon-only ${isSaved ? 'active' : ''}" data-action="save" data-id="${esc(v.id)}"
            aria-pressed="${isSaved}" title="${isSaved ? 'Remove from garage' : 'Save to garage'}">
      <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M12 20.5 4.5 13a4.7 4.7 0 0 1 6.6-6.6l.9.9.9-.9a4.7 4.7 0 1 1 6.6 6.6z"/></svg>
      <span class="sr-only">Save</span>
    </button>
    <button type="button" class="btn icon-only ${inCompare ? 'active' : ''}" data-action="compare" data-id="${esc(v.id)}"
            aria-pressed="${inCompare}" title="${inCompare ? 'Remove from compare' : 'Add to compare'}">
      <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M4 6h7v12H4zm9 3h7v9h-7z"/></svg>
      <span class="sr-only">Compare</span>
    </button>
  </div>
</article>`;
}

/** Shown anywhere a quote is needed but no ZIP has been entered. */
export function zipGate(message = 'Enter a ZIP code to see rates.') {
  return `
<div class="empty">
  <h2>${esc(message)}</h2>
  <p class="muted">
    Lease pricing is local: taxes, fees, dealer supply and transport all move with your ZIP code.
  </p>
  <button type="button" class="btn primary lg" data-action="open-zip">Set your ZIP code</button>
</div>`;
}

/** The full payment ledger for a quote. */
export function paymentLedger(q, v) {
  const taxRow = q.taxMethod === 'monthly'
    ? `<tr><td>Sales tax (${pct(q.taxRate, 2)})</td><td>${moneyCents(q.monthlyTax)}</td></tr>`
    : `<tr class="sub"><td>Sales tax</td><td>collected at signing</td></tr>`;

  return `
<table class="ledger">
  <caption>Monthly payment</caption>
  <tbody>
    <tr><td>Depreciation</td><td>${moneyCents(q.depreciation)}</td></tr>
    <tr><td>Rent charge (${mf(q.moneyFactor)} MF · ${q.apr.toFixed(2)}% APR)</td><td>${moneyCents(q.rentCharge)}</td></tr>
    ${taxRow}
    <tr class="total"><td>Payment</td><td>${moneyCents(q.monthlyPayment)}</td></tr>
  </tbody>
</table>

<table class="ledger" style="margin-top:1rem">
  <caption>Due at signing</caption>
  <tbody>
    <tr><td>First month's payment</td><td>${moneyCents(q.monthlyPayment)}</td></tr>
    <tr><td>Cap cost reduction (your down payment)</td><td>${money(q.down)}</td></tr>
    <tr><td>Documentation fee</td><td>${money(q.docFee)}</td></tr>
    <tr><td>Title, registration &amp; plates</td><td>${money(q.regFee)}</td></tr>
    <tr><td>Delivery to ${esc(q.zip)}</td><td>${q.transportFee ? money(q.transportFee) : 'Included'}</td></tr>
    ${q.upfrontTax > 0 ? `<tr><td>Sales tax — ${esc(taxMethodLabel(q.taxMethod).toLowerCase())}</td><td>${money(q.upfrontTax)}</td></tr>` : ''}
    <tr class="total"><td>Total due at signing</td><td>${money(q.driveOff)}</td></tr>
  </tbody>
</table>

<table class="ledger" style="margin-top:1rem">
  <caption>How the deal is built</caption>
  <tbody>
    <tr><td>MSRP as configured</td><td>${money(q.msrp)}</td></tr>
    <tr><td>Broker discount (${pct(q.discountPct)})</td><td>−${money(q.discount)}</td></tr>
    <tr class="sub"><td>Selling price</td><td>${money(q.sellingPrice)}</td></tr>
    <tr><td>Lease cash &amp; rebates</td><td>−${money(q.incentives)}</td></tr>
    <tr><td>Acquisition fee (capitalized)</td><td>${money(q.acqFee)}</td></tr>
    <tr class="sub"><td>Adjusted capitalized cost</td><td>${money(q.adjustedCap)}</td></tr>
    <tr><td>Residual value (${pct(q.residualPct)} of MSRP at ${q.term} mo)</td><td>${money(q.residualValue)}</td></tr>
    <tr class="sub"><td>Disposition fee at turn-in</td><td>${money(q.dispFee)}</td></tr>
    <tr class="total"><td>Total cost of the lease</td><td>${money(q.totalCost)}</td></tr>
  </tbody>
</table>

<details class="explain">
  <summary>How we get to ${moneyCents(q.dailyRate)} a day</summary>
  <p class="faint">
    Everything you will pay over the ${q.term}-month term — ${money(q.driveOff)} at signing,
    ${q.term - 1} more payments of ${moneyCents(q.monthlyPayment)}, and the ${money(q.dispFee)}
    disposition fee — divided by ${num(q.term * 30.4375)} days. That works out to
    ${moneyCents(q.costPerMile)} per included mile across ${num(q.milesIncluded)} miles.
  </p>
</details>`;
}

/** Compact quote figures used in the hero and garage rail. */
export function miniQuote(q) {
  return `
<div class="hero-quote-rows">
  <div class="spec-row" style="justify-content:space-between">
    <span>Monthly</span><span><b>${money(q.monthlyPayment)}</b></span>
  </div>
  <div class="spec-row" style="justify-content:space-between">
    <span>Due at signing</span><span><b>${money(q.driveOff)}</b></span>
  </div>
  <div class="spec-row" style="justify-content:space-between">
    <span>${q.term} mo · ${mileageLabel(q.milesPerYear)}</span>
    <span><b>${mf(q.moneyFactor)} MF</b></span>
  </div>
</div>`;
}

export function pageHead(title, subtitle, crumb) {
  return `
<header class="page-head">
  ${crumb ? `<div class="breadcrumb">${crumb}</div>` : ''}
  <h1>${esc(title)}</h1>
  ${subtitle ? `<p class="muted">${subtitle}</p>` : ''}
</header>`;
}
