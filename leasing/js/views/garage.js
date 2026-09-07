// garage.js — saved vehicles and submitted reservations.

import { vehicleById } from '../data/vehicles.js';
import { quote } from '../lib/pricing.js';
import { esc, money, moneyCents, longDate, mileageLabel, num } from '../lib/format.js';
import { vehicleCard, zipGate, pageHead } from '../ui/components.js';
import { vehicleGlyph } from '../lib/art.js';

function reservationCard(r) {
  const v = vehicleById(r.vehicleId);
  return `
<article class="summary-card" style="display:grid;grid-template-columns:96px minmax(0,1fr);gap:1rem;align-items:center">
  <div style="background:var(--bg-sunken);border-radius:var(--radius);padding:0.35rem">
    ${v ? vehicleGlyph(v, r.colorHex ?? '#5a6570') : ''}
  </div>
  <div>
    <div class="spec-row" style="margin:0 0 0.25rem">
      <span class="badge stock">${esc(r.reference)}</span>
      <span>Submitted ${esc(longDate(r.dateKey))}</span>
    </div>
    <h3 style="margin:0 0 0.15rem">${esc(r.vehicleName)}</h3>
    <p class="muted" style="margin:0 0 0.35rem;font-size:0.88rem">
      ${esc(r.trim)} · ${esc(r.color)} · ${r.term} mo · ${mileageLabel(r.milesPerYear)} · ZIP ${esc(r.zip)}
    </p>
    <div class="spec-row" style="margin:0">
      <span><b>${moneyCents(r.dailyRate)}</b>/day</span>
      <span><b>${money(r.monthlyPayment)}</b>/mo</span>
      <span><b>${money(r.driveOff)}</b> at signing</span>
      <span>Delivery ~${r.etaDays} days</span>
    </div>
  </div>
</article>`;
}

export function render(ctx) {
  const { zip, state, dateKey } = ctx;

  const reservations = state.reservations.length
    ? `
<section class="section" style="padding-top:2.5rem">
  <div class="section-head">
    <div>
      <h2>Your reservations</h2>
      <p class="muted">${num(state.reservations.length)} request${state.reservations.length === 1 ? '' : 's'} submitted from this browser.</p>
    </div>
  </div>
  <div class="grid">${state.reservations.map(reservationCard).join('')}</div>
</section>`
    : '';

  if (!zip) {
    return {
      html: `<div class="shell page">${pageHead('Your garage')}${zipGate('Enter a ZIP to price your saved vehicles')}${reservations}</div>`,
    };
  }

  const saved = state.saved
    .map((id) => vehicleById(id))
    .filter(Boolean)
    .map((v) => ({ v, q: quote(v, zip, state.config, dateKey) }))
    .sort((a, b) => a.q.dailyRate - b.q.dailyRate);

  const total = saved.reduce((sum, { q }) => sum + q.dailyRate, 0);

  return {
    html: `
<div class="shell page">
  ${pageHead(
    'Your garage',
    saved.length
      ? `${num(saved.length)} saved vehicle${saved.length === 1 ? '' : 's'}, repriced for <b>${esc(zip.zip)}</b> on ${esc(longDate(dateKey))}.`
      : 'Save vehicles while you browse and they will be repriced here every day.',
  )}

  ${saved.length
    ? `
    <dl class="stat-tiles" style="margin-bottom:1.5rem">
      <div class="tile"><dt>Cheapest saved</dt><dd>${moneyCents(saved[0].q.dailyRate)}<small>/day</small></dd></div>
      <div class="tile"><dt>Most expensive</dt><dd>${moneyCents(saved[saved.length - 1].q.dailyRate)}<small>/day</small></dd></div>
      <div class="tile"><dt>Spread</dt><dd>${moneyCents(saved[saved.length - 1].q.dailyRate - saved[0].q.dailyRate)}<small>/day</small></dd></div>
      <div class="tile"><dt>Average</dt><dd>${moneyCents(total / saved.length)}<small>/day</small></dd></div>
    </dl>
    <div class="grid grid-cards">${saved.map(({ v, q }) => vehicleCard(v, q, state)).join('')}</div>`
    : `<div class="empty">
         <h3>Nothing saved yet</h3>
         <p>Tap the heart on any listing to keep an eye on how its rate moves day to day.</p>
         <a class="btn primary" href="#/browse">Browse inventory</a>
       </div>`}

  ${reservations}
</div>`,
  };
}
