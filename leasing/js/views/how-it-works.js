// how-it-works.js — explains the pricing model and what the numbers mean.

import { SERVICED_STATE_COUNT } from '../data/geo.js';
import { VEHICLES } from '../data/vehicles.js';
import { money, moneyCents } from '../lib/format.js';
import { pageHead } from '../ui/components.js';

export function render() {
  return {
    html: `
<div class="shell page" style="max-width:820px">
  ${pageHead(
    'How BrokerLease prices a deal',
    'Same math the dealer’s finance office runs — printed where you can see it.',
  )}

  <section class="section" style="padding-top:0">
    <h2>1. The four numbers behind every lease</h2>
    <p class="muted">
      A lease is not a loan on the whole car. You pay for the part of the car you use up, plus
      interest on the money the bank has tied up while you use it.
    </p>
    <table class="ledger">
      <tbody>
        <tr><td><b>Selling price</b></td><td>What we negotiate off MSRP for you</td></tr>
        <tr><td><b>Residual value</b></td><td>What the bank says the car is worth at turn-in</td></tr>
        <tr><td><b>Money factor</b></td><td>The lease version of an interest rate — multiply by 2400 for APR</td></tr>
        <tr><td><b>Term &amp; mileage</b></td><td>How long you keep it and how far you drive it</td></tr>
      </tbody>
    </table>
    <p class="faint" style="margin-top:0.75rem">
      Depreciation per month = (adjusted cap cost − residual) ÷ term.
      Rent charge per month = (adjusted cap cost + residual) × money factor.
      Add them, add tax, and that's the payment.
    </p>
  </section>

  <section class="section">
    <h2>2. Why your ZIP code changes the number</h2>
    <p class="muted">Four separate things move with location, and they compound:</p>
    <ul class="feature-list">
      <li><b>Tax method.</b> Some states tax each monthly payment. Others tax the sum of all
          payments at signing. Texas and Georgia tax the full vehicle price up front. Five states
          don't tax leases at all.</li>
      <li><b>Tax rate.</b> A blended state and local rate that ranges from zero to well over 10%.</li>
      <li><b>Fees.</b> Documentation fees are capped by law in some states and unregulated in
          others — the spread across ${SERVICED_STATE_COUNT} states runs from ${money(85)} to ${money(899)}.
          Title and registration vary just as much.</li>
      <li><b>Supply and delivery.</b> Hot metros discount less off MSRP but hold more inventory;
          rural markets discount harder and add a transport charge.</li>
    </ul>
    <p class="muted" style="margin-top:1rem">
      Add electric-vehicle credits that only some states offer, and the same car on the same day can
      differ by several dollars a day between two ZIP codes.
    </p>
  </section>

  <section class="section">
    <h2>3. Why we lead with a daily rate</h2>
    <p class="muted">
      Monthly payments are the easiest number in the car business to manipulate. Move ${money(3000)}
      to the signing table and the payment drops about ${moneyCents(83)} a month on a 36-month deal —
      but you haven't saved anything, you have prepaid. Stretch a 36-month term to 48 and the payment
      falls again while the total cost rises.
    </p>
    <p class="muted">
      The all-in daily rate closes those doors. It divides <em>everything</em> — drive-off, every
      payment, the disposition fee at turn-in — by the number of days you hold the keys. It is the
      one number that gets worse when a deal gets worse.
    </p>
  </section>

  <section class="section">
    <h2>4. Why the rates change every day</h2>
    <p class="muted">
      Captive lenders (Toyota Financial, Honda Financial, BMW Financial and the rest) publish new
      programs on a rolling basis, and manufacturers layer regional lease cash on top. A model that
      is the best value on the board today can be mid-pack tomorrow. Our board refreshes at midnight
      local time; a quote you save is repriced automatically the next morning, and reservations hold
      the day's rate for 48 hours.
    </p>
  </section>

  <section class="section">
    <div class="notice warn">
      <b>About these numbers.</b> This is a demonstration application. All ${VEHICLES.length} vehicles,
      their money factors, residual values, incentives, tax rates and fees are realistic estimates
      modelled from published industry norms — not live lender programs. Nothing here is an offer of
      credit, and no data leaves your browser.
    </div>
  </section>

  <div style="display:flex;gap:0.6rem;flex-wrap:wrap">
    <a class="btn primary" href="#/browse">Browse today's inventory</a>
    <a class="btn" href="#/rates">See the full rate sheet</a>
  </div>
</div>`,
  };
}
