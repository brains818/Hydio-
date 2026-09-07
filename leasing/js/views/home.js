// home.js — landing page: ZIP capture, today's board, and featured daily rates.

import { VEHICLES, BODIES } from '../data/vehicles.js';
import { SAMPLE_ZIPS, SERVICE_AREA, lookupZip, taxRateRange } from '../data/geo.js';
import { quote } from '../lib/pricing.js';
import { esc, money, moneyCents, longDate, num } from '../lib/format.js';
import { vehicleArt } from '../lib/art.js';
import { vehicleCard, miniQuote, vehicleTitle } from '../ui/components.js';
import { setZip } from '../lib/store.js';
import { navigate } from '../lib/router.js';

function heroCard(ctx) {
  const { zip, dateKey, board } = ctx;
  if (!zip) {
    return `
<aside class="hero-card">
  <div class="hero-card-head">
    <h3>Today's SoCal board</h3>
    <span class="faint">${esc(longDate(dateKey))}</span>
  </div>
  <dl class="stat-tiles">
    <div class="tile"><dt>Market index</dt><dd>${board.index.toFixed(2)}</dd></div>
    <div class="tile"><dt>Lease cash</dt><dd>${Math.round(board.incentiveMult * 100)}<small>% of program</small></dd></div>
    <div class="tile"><dt>Models quoted</dt><dd>${VEHICLES.length}</dd></div>
    <div class="tile"><dt>Submarkets</dt><dd>${SERVICE_AREA.submarketCount}<small> in SoCal</small></dd></div>
  </dl>
  <p class="faint" style="margin-top:0.9rem;margin-bottom:0">
    Add a ZIP and every number re-prices to that city — district sales tax, dealer supply
    and the drive from the delivering store included.
  </p>
</aside>`;
  }

  // With a ZIP we can show a real deal: the cheapest daily rate in that market.
  const best = ctx.priced.slice().sort((a, b) => a.q.dailyRate - b.q.dailyRate)[0];
  return `
<aside class="hero-card">
  <div class="hero-card-head">
    <h3>Lowest daily rate in ${esc(zip.market)}</h3>
    <span class="faint">${esc(zip.zip)}</span>
  </div>
  <div class="hero-art">${vehicleArt(best.v, best.q.color[1])}</div>
  <div class="card-title" style="margin-top:0.75rem">
    <div>
      <h3 style="margin:0"><a href="#/vehicle/${esc(best.v.id)}">${esc(vehicleTitle(best.v))}</a></h3>
      <div class="trim">${esc(best.v.trim)}</div>
    </div>
    <div class="rate-block">
      <div class="rate-value">${moneyCents(best.q.dailyRate)}<small>/day</small></div>
    </div>
  </div>
  ${miniQuote(best.q)}
  <a class="btn primary" style="width:100%;margin-top:0.9rem" href="#/vehicle/${esc(best.v.id)}">Build this lease</a>
</aside>`;
}

export function render(ctx) {
  const { zip, dateKey } = ctx;

  // With no ZIP yet, the page still opens on real listings rather than an empty
  // gate — priced for a sample market and labelled as such.
  const previewZip = zip ?? lookupZip(SAMPLE_ZIPS[0]);
  const pool = zip
    ? ctx.priced
    : VEHICLES.map((v) => ({ v, q: quote(v, previewZip, ctx.state.config, dateKey) }));

  const featured = pool
    .slice()
    .sort((a, b) => (b.q.isHotDeal - a.q.isHotDeal) || (a.q.dailyRate - b.q.dailyRate))
    .slice(0, 6)
    .map(({ v, q }) => vehicleCard(v, q, ctx.state))
    .join('');

  const bodyLinks = BODIES.map(
    (b) => `<a class="chip-btn" href="#/browse?body=${b.id}">${esc(b.label)}</a>`,
  ).join('');

  return {
    html: `
<section class="hero">
  <div class="shell hero-grid">
    <div>
      <span class="eyebrow"><span class="live-dot"></span> Rates for ${esc(longDate(dateKey))}</span>
      <h1>Southern California lease rates, by the day.</h1>
      <p class="lede">
        We broker leases from Santa Barbara to the border. We pull the same lender programs the
        dealers do, add the district tax your city actually charges, and show one honest number —
        what the car costs you per day, all in. The board refreshes every morning.
      </p>

      <form class="zip-search" id="hero-zip-form" novalidate>
        <input type="text" name="zip" inputmode="numeric" maxlength="5"
               placeholder="SoCal ZIP code" aria-label="ZIP code"
               autocomplete="postal-code" value="${esc(ctx.state.zip)}" />
        <button class="btn primary lg" type="submit">See today's rates</button>
      </form>
      <p class="field-error" id="hero-zip-error" role="alert" hidden></p>

      <div class="hero-samples">
        <span class="faint">Try:</span>
        ${SAMPLE_ZIPS.map((z) => `<button type="button" class="chip-btn" data-action="use-zip" data-zip="${z}">${z}</button>`).join('')}
      </div>

      <div class="hero-trust">
        <div><strong>${VEHICLES.length}</strong><span>models on program</span></div>
        <div><strong>${SERVICE_AREA.countyCount}</strong><span>SoCal counties</span></div>
        <div><strong>Daily</strong><span>rate refresh</span></div>
        <div><strong>$0</strong><span>broker fee to shop</span></div>
      </div>
    </div>
    ${heroCard(ctx)}
  </div>
</section>

<div class="shell">
  <section class="section">
    <div class="section-head">
      <div>
        <h2>${zip ? `Today's best rates near ${esc(zip.market)}` : "Today's best rates"}</h2>
        <p class="muted">
          ${zip
            ? `Quoted for ${esc(zip.zip)} at ${ctx.state.config.term} months, 12k miles a year, ${money(ctx.state.config.down)} down.`
            : `Example pricing for ${esc(previewZip.zip)} — ${esc(previewZip.market)}. Add your ZIP above for local rates.`}
        </p>
      </div>
      <a class="btn" href="#/browse">Browse all inventory</a>
    </div>
    <div class="grid grid-cards">${featured}</div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <h2>Shop by body style</h2>
        <p class="muted">Serving ${SERVICE_AREA.counties.slice(0, -1).join(', ')} and ${SERVICE_AREA.counties.at(-1)} counties.</p>
      </div>
    </div>
    <div class="hero-samples">${bodyLinks}</div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <h2>How a broker deal works</h2>
        <p class="muted">Four steps, no showroom, no four-square worksheet.</p>
      </div>
      <a class="btn ghost" href="#/how-it-works">Read the detail →</a>
    </div>
    <div class="steps">
      <div class="step">
        <span class="step-num">1</span>
        <h3>Tell us your ZIP</h3>
        <p>District tax runs ${(taxRateRange().min * 100).toFixed(2)}% to ${(taxRateRange().max * 100).toFixed(2)}% across our footprint. On a ${money(50000)} car that gap alone is real money.</p>
      </div>
      <div class="step">
        <span class="step-num">2</span>
        <h3>Shop the daily rate</h3>
        <p>Every listing shows all-in cost per day, so a ${money(4000)} drive-off can't hide behind a low monthly payment.</p>
      </div>
      <div class="step">
        <span class="step-num">3</span>
        <h3>Build your terms</h3>
        <p>Move term, annual mileage, down payment and credit tier and watch the rate recalculate line by line.</p>
      </div>
      <div class="step">
        <span class="step-num">4</span>
        <h3>Reserve and take delivery</h3>
        <p>We source the exact car from our SoCal dealer network and bring it to you. ${num(0)} showroom visits required.</p>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="summary-card">
      <h2 style="margin-top:0">Why price a lease by the day?</h2>
      <p class="muted" style="max-width:70ch">
        A monthly payment is easy to manipulate: push money to the signing table, stretch the term,
        cut the mileage allowance, and almost anything can be made to look like a bargain. The daily
        rate can't be gamed the same way. It takes every dollar you will hand over — the drive-off,
        every payment, the disposition fee at turn-in — and spreads it across the days you actually
        have the keys. Two cars with identical monthly payments routinely differ by
        ${moneyCents(4.5)} a day once the real terms are in view.
      </p>
      <a class="btn subtle" href="#/rates">See today's full rate sheet →</a>
    </div>
  </section>
</div>`,

    mount(root) {
      const form = root.querySelector('#hero-zip-form');
      const error = root.querySelector('#hero-zip-error');
      form?.addEventListener('submit', (event) => {
        event.preventDefault();
        const value = new FormData(form).get('zip')?.toString().trim() ?? '';
        if (!/^\d{5}$/.test(value)) {
          error.textContent = 'Enter a 5-digit ZIP code.';
          error.hidden = false;
          return;
        }
        if (!lookupZip(value)) {
          error.textContent = `${value} is outside Southern California. Try a ZIP in LA, Orange, San Diego, Riverside, San Bernardino, Imperial, Ventura or Santa Barbara county.`;
          error.hidden = false;
          return;
        }
        error.hidden = true;
        setZip(value);
        navigate('/browse');
      });
    },
  };
}
