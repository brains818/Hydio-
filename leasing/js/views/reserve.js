// reserve.js — four-step reservation flow for a configured lease.
//
// The flow keeps its own local state (module scope, keyed to the vehicle) so
// typing in a field never round-trips through the global store and re-renders
// the page. Only the final submit writes a reservation.

import { vehicleById } from '../data/vehicles.js';
import { quote, CREDIT_TIERS } from '../lib/pricing.js';
import { taxNote } from '../data/geo.js';
import { esc, money, moneyCents, num, mileageLabel, longDate, shortDate } from '../lib/format.js';
import { vehicleArt } from '../lib/art.js';
import { zipGate, pageHead, vehicleTitle } from '../ui/components.js';
import { addReservation, nextReferenceId, setConfig } from '../lib/store.js';
import { navigate } from '../lib/router.js';

const STEPS = ['Your deal', 'Contact', 'Delivery', 'Review'];

const BLANK = {
  firstName: '', lastName: '', email: '', phone: '',
  address: '', city: '', deliveryZip: '', preferredDate: '',
  handover: 'delivery', employment: 'employed', consent: false, notes: '',
};

let flow = { vehicleId: null, step: 0, data: { ...BLANK }, errors: {} };

function resetFlow(vehicleId, zip) {
  flow = {
    vehicleId,
    step: 0,
    data: { ...BLANK, deliveryZip: zip?.zip ?? '' },
    errors: {},
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function validate(step, data, zip) {
  const errors = {};
  if (step === 1) {
    if (!data.firstName.trim()) errors.firstName = 'Required';
    if (!data.lastName.trim()) errors.lastName = 'Required';
    if (!EMAIL_RE.test(data.email.trim())) errors.email = 'Enter a valid email address';
    if (data.phone.replace(/\D/g, '').length < 10) errors.phone = 'Enter a 10-digit phone number';
  }
  if (step === 2) {
    if (!data.address.trim()) errors.address = 'Required';
    if (!data.city.trim()) errors.city = 'Required';
    if (!/^\d{5}$/.test(data.deliveryZip.trim())) errors.deliveryZip = 'Enter a 5-digit ZIP';
    else if (data.deliveryZip.trim() !== zip.zip) {
      errors.deliveryZip = `Quote is priced for ${zip.zip}. Change your ZIP in the header to requote.`;
    }
  }
  if (step === 3 && !data.consent) {
    errors.consent = 'Please acknowledge before submitting';
  }
  return errors;
}

function field(name, label, value, error, attrs = '') {
  return `
<label class="field">
  <span>${esc(label)}</span>
  <input name="${name}" value="${esc(value)}" ${attrs} />
  ${error ? `<span class="field-error" style="margin:0">${esc(error)}</span>` : ''}
</label>`;
}

function dealStep(v, q, zip, cfg) {
  return `
<div class="summary-card">
  <div style="background:var(--bg-sunken);border-radius:var(--radius);padding:0.5rem 1rem;margin-bottom:1rem">
    ${vehicleArt(v, q.color[1])}
  </div>
  <div class="card-title">
    <div>
      <h3 style="margin:0">${esc(vehicleTitle(v))}</h3>
      <div class="trim">${esc(v.trim)} · ${esc(q.color[0])}</div>
    </div>
    <div class="rate-block">
      <div class="rate-value">${money(q.monthlyPayment)}<small>/mo</small></div>
      <div class="rate-sub">${money(q.driveOff)} at signing</div>
    </div>
  </div>

  <dl class="stat-tiles" style="margin-top:1rem">
    <div class="tile"><dt>Term</dt><dd>${cfg.term}<small> months</small></dd></div>
    <div class="tile"><dt>Mileage</dt><dd>${num(cfg.milesPerYear)}<small>/yr</small></dd></div>
    <div class="tile"><dt>Cash up front</dt><dd>${money(q.down)}</dd></div>
    <div class="tile"><dt>Due at signing</dt><dd>${money(q.driveOff)}</dd></div>
  </dl>

  <div class="notice info" style="margin-top:1rem">
    <b>${esc(q.dealer.name)}</b> in ${esc(q.dealer.city)}, ${q.dealer.distanceMi} mi away —
    ${esc(q.dealer.headline)}, ends ${esc(shortDate(q.dealer.expires))}.
    ${esc(taxNote(zip))}.
    ${q.stock.inStock
      ? `${q.stock.local} in stock within 25 miles; delivery in about ${q.stock.etaDays} days.`
      : `We will locate one from the ${q.stock.regional} in the region; about ${q.stock.etaDays} days.`}
  </div>

  <p class="faint" style="margin:0.9rem 0 0">
    Need different terms? <a href="#/vehicle/${esc(v.id)}">Reconfigure this lease</a> and come back —
    or adjust the credit tier below, which is the one thing that moves the rate after a soft check.
  </p>

  <label class="field" style="max-width:320px;margin-top:0.75rem">
    <span>Credit tier</span>
    <select name="creditTier">
      ${CREDIT_TIERS.map((t) => `<option value="${t.id}" ${cfg.creditTier === t.id ? 'selected' : ''}>${esc(t.label)} — ${esc(t.range)}</option>`).join('')}
    </select>
  </label>
</div>`;
}

function contactStep(data, errors) {
  return `
<div class="summary-card">
  <h3 style="margin-top:0">Who are we quoting?</h3>
  <p class="muted">We use this to run a soft credit check with the lender. No hard pull happens without your say-so.</p>
  <div class="form-grid">
    ${field('firstName', 'First name', data.firstName, errors.firstName, 'autocomplete="given-name"')}
    ${field('lastName', 'Last name', data.lastName, errors.lastName, 'autocomplete="family-name"')}
    ${field('email', 'Email', data.email, errors.email, 'type="email" autocomplete="email"')}
    ${field('phone', 'Mobile phone', data.phone, errors.phone, 'type="tel" autocomplete="tel" inputmode="tel"')}
  </div>
  <label class="field">
    <span>Employment</span>
    <select name="employment">
      <option value="employed" ${data.employment === 'employed' ? 'selected' : ''}>Employed</option>
      <option value="self" ${data.employment === 'self' ? 'selected' : ''}>Self-employed</option>
      <option value="retired" ${data.employment === 'retired' ? 'selected' : ''}>Retired</option>
      <option value="student" ${data.employment === 'student' ? 'selected' : ''}>Student</option>
    </select>
  </label>
</div>`;
}

function deliveryStep(data, errors, zip) {
  return `
<div class="summary-card">
  <h3 style="margin-top:0">Where should it go?</h3>
  <p class="muted">Most deliveries in ${esc(zip.market)} happen within a week of credit approval.</p>

  <div class="segmented" style="max-width:340px;margin-bottom:1rem" role="group" aria-label="Handover">
    <button type="button" data-handover="delivery" aria-pressed="${data.handover === 'delivery'}">Deliver to me</button>
    <button type="button" data-handover="pickup" aria-pressed="${data.handover === 'pickup'}">Pick up at dealer</button>
  </div>

  ${field('address', 'Street address', data.address, errors.address, 'autocomplete="street-address"')}
  <div class="form-grid">
    ${field('city', 'City', data.city, errors.city, 'autocomplete="address-level2"')}
    ${field('deliveryZip', 'ZIP code', data.deliveryZip, errors.deliveryZip, 'inputmode="numeric" maxlength="5" autocomplete="postal-code"')}
    ${field('preferredDate', 'Preferred date', data.preferredDate, null, 'type="date"')}
  </div>
  <label class="field">
    <span>Anything we should know? (optional)</span>
    <textarea name="notes" rows="3" placeholder="Trade-in, a colour you would swap to, timing constraints…">${esc(data.notes)}</textarea>
  </label>
</div>`;
}

function reviewStep(v, q, data, errors, zip, cfg) {
  const handover = data.handover === 'pickup' ? 'Pick up at the delivering dealer' : `Delivery to ${data.address}, ${data.city} ${data.deliveryZip}`;
  return `
<div class="summary-card">
  <h3 style="margin-top:0">Review and submit</h3>
  <table class="ledger">
    <tbody>
      <tr><td>Vehicle</td><td>${esc(vehicleTitle(v))} ${esc(v.trim)}</td></tr>
      <tr><td>Colour</td><td>${esc(q.color[0])}</td></tr>
      <tr><td>Terms</td><td>${cfg.term} months · ${mileageLabel(cfg.milesPerYear)} · ${money(q.down)} up front</td></tr>
      <tr><td>Delivering dealer</td><td>${esc(q.dealer.name)} · ${esc(q.dealer.headline)}</td></tr>
      <tr><td>Credit tier</td><td>${esc(q.creditTier.label)} (${esc(q.creditTier.range)})</td></tr>
      <tr><td>Contact</td><td>${esc(data.firstName)} ${esc(data.lastName)} · ${esc(data.email)} · ${esc(data.phone)}</td></tr>
      <tr><td>Handover</td><td>${esc(handover)}</td></tr>
      ${data.preferredDate ? `<tr><td>Preferred date</td><td>${esc(data.preferredDate)}</td></tr>` : ''}
      <tr class="sub"><td>Due at signing</td><td>${money(q.driveOff)}</td></tr>
      <tr class="sub"><td>Total cost of lease</td><td>${money(q.totalCost)}</td></tr>
      <tr class="total"><td>Monthly payment</td><td>${moneyCents(q.monthlyPayment)}</td></tr>
    </tbody>
  </table>

  <label class="check" style="margin-top:1rem;align-items:flex-start">
    <input type="checkbox" name="consent" ${data.consent ? 'checked' : ''} />
    <span>
      I understand this is a rate request, not a binding contract, and that final terms depend on
      lender approval and vehicle availability. Rates quoted today expire at midnight.
    </span>
  </label>
  ${errors.consent ? `<p class="field-error">${esc(errors.consent)}</p>` : ''}
</div>`;
}

export function render(ctx, params) {
  const v = vehicleById(params.id);
  const { zip, state, dateKey } = ctx;

  if (!v) {
    return {
      html: `<div class="shell page"><div class="empty"><h2>We don't carry that model</h2>
             <a class="btn primary" href="#/browse">Back to inventory</a></div></div>`,
    };
  }
  if (!zip) {
    return { html: `<div class="shell page">${pageHead('Reserve your lease')}${zipGate()}</div>` };
  }
  if (flow.vehicleId !== v.id) resetFlow(v.id, zip);

  return {
    html: `
<div class="shell page" style="max-width:820px">
  <div class="breadcrumb"><a href="#/vehicle/${esc(v.id)}">${esc(vehicleTitle(v))}</a> › Reserve</div>
  ${pageHead('Reserve your lease', `We hold the ${esc(dateKey)} rate for 48 hours while the lender reviews.`)}
  <div id="reserve-root"></div>
</div>`,

    mount(root) {
      const host = root.querySelector('#reserve-root');

      function paint() {
        const q = quote(v, zip, { ...state.config }, dateKey);
        const { step, data, errors } = flow;
        const body =
          step === 0 ? dealStep(v, q, zip, state.config)
          : step === 1 ? contactStep(data, errors)
          : step === 2 ? deliveryStep(data, errors, zip)
          : reviewStep(v, q, data, errors, zip, state.config);

        host.innerHTML = `
<div class="progress-rail">
  ${STEPS.map((label, i) => `<span class="${i < step ? 'done' : i === step ? 'active' : ''}">${i + 1}. ${esc(label)}</span>`).join('')}
</div>
<form id="reserve-form" novalidate>
  ${body}
  <div class="form-actions">
    <button type="button" class="btn ghost" id="back-btn" ${step === 0 ? 'disabled' : ''}>← Back</button>
    <button type="submit" class="btn primary lg">
      ${step === STEPS.length - 1 ? 'Submit reservation request' : 'Continue →'}
    </button>
  </div>
</form>`;

        const form = host.querySelector('#reserve-form');

        form.querySelectorAll('input, textarea, select').forEach((input) => {
          input.addEventListener('input', () => {
            const key = input.name;
            if (!key) return;
            if (key === 'creditTier') return; // handled below — it changes the quote
            flow.data[key] = input.type === 'checkbox' ? input.checked : input.value;
          });
        });

        form.querySelector('[name="creditTier"]')?.addEventListener('change', (e) => {
          setConfig({ creditTier: e.target.value });
        });

        form.querySelectorAll('[data-handover]').forEach((btn) => {
          btn.addEventListener('click', () => {
            flow.data.handover = btn.dataset.handover;
            paint();
          });
        });

        host.querySelector('#back-btn').addEventListener('click', () => {
          if (flow.step > 0) {
            flow.step -= 1;
            flow.errors = {};
            paint();
          }
        });

        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const errs = validate(flow.step, flow.data, zip);
          flow.errors = errs;
          if (Object.keys(errs).length) {
            paint();
            host.querySelector('.field-error')?.scrollIntoView({ block: 'center' });
            return;
          }
          if (flow.step < STEPS.length - 1) {
            flow.step += 1;
            paint();
            host.scrollIntoView({ block: 'start' });
            return;
          }

          const fresh = quote(v, zip, state.config, dateKey);
          const reference = nextReferenceId();
          addReservation({
            reference,
            dateKey,
            vehicleId: v.id,
            vehicleName: vehicleTitle(v),
            trim: v.trim,
            color: fresh.color[0],
            colorHex: fresh.color[1],
            zip: zip.zip,
            market: zip.market,
            term: fresh.term,
            milesPerYear: fresh.milesPerYear,
            down: fresh.down,
            dealerName: fresh.dealer.name,
            dealerCity: fresh.dealer.city,
            dealerOffer: fresh.dealer.headline,
            monthlyPayment: fresh.monthlyPayment,
            driveOff: fresh.driveOff,
            totalCost: fresh.totalCost,
            etaDays: fresh.stock.etaDays,
            contact: {
              name: `${flow.data.firstName} ${flow.data.lastName}`.trim(),
              email: flow.data.email,
              phone: flow.data.phone,
            },
            handover: flow.data.handover,
            address: flow.data.address,
            city: flow.data.city,
            preferredDate: flow.data.preferredDate,
            notes: flow.data.notes,
            submittedAt: new Date().toISOString(),
          });
          resetFlow(null, zip);
          navigate(`/reserved/${reference}`);
        });
      }

      paint();
    },
  };
}

/** Confirmation screen, reachable at #/reserved/:reference. */
export function renderConfirmation(ctx, params) {
  const r = ctx.state.reservations.find((x) => x.reference === params.reference);
  if (!r) {
    return {
      html: `<div class="shell page"><div class="empty"><h2>We can't find that reservation</h2>
             <p>Reservations are stored in this browser only.</p>
             <a class="btn primary" href="#/garage">Open your garage</a></div></div>`,
    };
  }
  const v = vehicleById(r.vehicleId);

  return {
    html: `
<div class="shell page" style="max-width:760px">
  <div class="notice good" style="margin-bottom:1.5rem">
    <b>Request received.</b> Reference ${esc(r.reference)} — we'll email ${esc(r.contact.email)} within one business day.
  </div>
  ${pageHead('Your lease is reserved', `Payment locked at the ${esc(longDate(r.dateKey))} board for 48 hours.`)}

  <div class="summary-card">
    ${v ? `<div style="background:var(--bg-sunken);border-radius:var(--radius);padding:0.5rem 1rem;margin-bottom:1rem">${vehicleArt(v, r.colorHex)}</div>` : ''}
    <h3 style="margin-top:0">${esc(r.vehicleName)}</h3>
    <p class="muted">${esc(r.trim)} · ${esc(r.color)}</p>
    <dl class="stat-tiles">
      <div class="tile"><dt>Monthly</dt><dd>${money(r.monthlyPayment)}</dd></div>
      <div class="tile"><dt>At signing</dt><dd>${money(r.driveOff)}</dd></div>
      <div class="tile"><dt>Cash up front</dt><dd>${money(r.down)}</dd></div>
      <div class="tile"><dt>Delivery</dt><dd>~${r.etaDays}<small> days</small></dd></div>
    </dl>
    <table class="ledger" style="margin-top:1rem">
      <tbody>
        <tr><td>Terms</td><td>${r.term} months · ${mileageLabel(r.milesPerYear)} · ${money(r.down)} up front</td></tr>
        <tr><td>Market</td><td>${esc(r.market)} (${esc(r.zip)})</td></tr>
        <tr><td>Delivering dealer</td><td>${esc(r.dealerName)}, ${esc(r.dealerCity)}<div class="faint">${esc(r.dealerOffer)}</div></td></tr>
        <tr><td>Handover</td><td>${r.handover === 'pickup' ? 'Dealer pickup' : `Delivery to ${esc(r.address)}, ${esc(r.city)}`}</td></tr>
        <tr><td>Total cost of lease</td><td>${money(r.totalCost)}</td></tr>
      </tbody>
    </table>
  </div>

  <div style="display:flex;gap:0.6rem;margin-top:1.25rem;flex-wrap:wrap">
    <a class="btn primary" href="#/garage">See it in your garage</a>
    <a class="btn" href="#/browse">Keep browsing</a>
  </div>

  <p class="faint" style="margin-top:1.5rem">
    This is a demonstration app: nothing was transmitted anywhere. Your reservation lives in this
    browser's local storage and no credit check was performed.
  </p>
</div>`,
  };
}
