// how-it-works.js — explains the pricing model and what the numbers mean.

import { SERVICE_AREA, taxRateRange } from '../data/geo.js';
import { VEHICLES } from '../data/vehicles.js';
import { money, moneyCents } from '../lib/format.js';
import { pageHead } from '../ui/components.js';

export function render() {
  return {
    html: `
<div class="shell page" style="max-width:820px">
  ${pageHead(
    'How we price a Southern California lease',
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
    <h2>2. Why your ZIP still changes the number inside SoCal</h2>
    <p class="muted">
      Everyone we quote is in California, so the <em>method</em> is the same everywhere: the state
      taxes each monthly payment, and taxes any cash you put down at signing. What moves is where
      you register the car.
    </p>
    <ul class="feature-list">
      <li><b>District sales tax.</b> California's base rate is 7.25%. Local districts stack on top,
          and across our ${SERVICE_AREA.countyCount} counties the result runs from
          ${(taxRateRange().min * 100).toFixed(2)}% to ${(taxRateRange().max * 100).toFixed(2)}% —
          Thousand Oaks and Camarillo sit at the floor, most of Los Angeles County at
          9.50%, and Santa Monica, Long Beach, Pasadena, Glendale and Burbank at the 10.25% ceiling.
          Drive twenty minutes and you cross three points of tax.</li>
      <li><b>Registration on value.</b> The DMV charges a vehicle licence fee of 0.65% of the
          selling price on top of title, plate and CHP fees, so registration on a
          ${money(80000)} car is not the same line item as on a ${money(30000)} one.</li>
      <li><b>Dealer supply and competition.</b> Los Angeles, Orange County and San Diego hold deep
          inventory but discount less off MSRP because they don't have to. The Coachella Valley
          and High Desert discount harder and have fewer cars on the ground.</li>
      <li><b>The drive.</b> Delivery is included across the coastal metros. Past the passes —
          Palm Springs, Victorville, El Centro, Santa Barbara — we add the transport cost of
          getting the car to you, and it takes a few days longer.</li>
    </ul>
    <p class="muted" style="margin-top:1rem">
      The dealer documentation fee is the one thing that <em>doesn't</em> vary: California caps it
      at ${money(85)} statewide, which is among the lowest in the country.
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
      programs on a rolling basis, and manufacturers layer Southern California regional lease cash
      on top — this is one of the most heavily subvented markets in the country, especially on EVs.
      A model that is the best value on the board today can be mid-pack tomorrow. Our board
      refreshes at midnight Pacific; a quote you save is repriced automatically the next morning,
      and reservations hold the day's rate for 48 hours.
    </p>
  </section>

  <section class="section">
    <div class="notice warn">
      <b>About these numbers.</b> This is a demonstration application. All ${VEHICLES.length} vehicles,
      their money factors, residual values, incentives, district tax rates and fees are realistic
      estimates modelled from published schedules and industry norms — not live lender programs or
      tax advice. Nothing here is an offer of credit, and no data leaves your browser.
    </div>
  </section>

  <div style="display:flex;gap:0.6rem;flex-wrap:wrap">
    <a class="btn primary" href="#/browse">Browse today's inventory</a>
    <a class="btn" href="#/rates">See the full rate sheet</a>
  </div>
</div>`,
  };
}
