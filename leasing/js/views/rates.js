// rates.js — the full rate sheet for the shopper's ZIP, refreshed daily.

import { taxNote } from '../data/geo.js';
import { DEAL_KIND_LABEL } from '../data/dealers.js';
import { esc, money, num, pct, mf, longDate, mileageLabel } from '../lib/format.js';
import { zipGate, pageHead, vehicleTitle } from '../ui/components.js';
import { formatCountdown, msUntilRefresh } from '../lib/rates.js';

function csvFor(priced, zip, dateKey) {
  const header = [
    'date', 'zip', 'city', 'year', 'make', 'model', 'trim', 'term_months',
    'miles_per_year', 'monthly_payment', 'cash_up_front', 'due_at_signing',
    'total_cost', 'money_factor', 'apr', 'residual_pct', 'selling_price', 'incentives',
    'dealer', 'dealer_miles', 'offer', 'offer_ends',
  ];
  const rows = priced.map(({ v, q }) => [
    dateKey, zip.zip, zip.city, v.year, v.make, v.model, v.trim, q.term,
    q.milesPerYear, q.monthlyPayment.toFixed(2), q.down, Math.round(q.driveOff),
    Math.round(q.totalCost), q.moneyFactor.toFixed(5), q.apr.toFixed(2),
    (q.residualPct * 100).toFixed(1), q.sellingPrice, q.incentives,
    q.dealer.name, q.dealer.distanceMi, DEAL_KIND_LABEL[q.dealer.kind], q.dealer.expires,
  ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => (/[",\n]/.test(String(cell)) ? `"${String(cell).replace(/"/g, '""')}"` : cell)).join(','))
    .join('\n');
}

export function render(ctx) {
  const { zip, state, dateKey, board, priced } = ctx;

  if (!zip) {
    return { html: `<div class="shell page">${pageHead("Today's rate sheet")}${zipGate()}</div>` };
  }

  const sorted = priced.slice().sort((a, b) => a.q.monthlyPayment - b.q.monthlyPayment);
  const cheapest = sorted[0];
  const signAndDrive = sorted.filter(({ q }) => q.dealer.kind === 'signAndDrive').length;
  const trendClass = board.indexChange > 0 ? 'up' : board.indexChange < 0 ? 'down' : 'flat';
  const trendSign = board.indexChange > 0 ? '+' : '';

  const rows = sorted
    .map(
      ({ v, q }) => `
    <tr>
      <td>
        <a href="#/vehicle/${esc(v.id)}"><b>${esc(vehicleTitle(v))}</b></a>
        <div class="faint">${esc(v.trim)}</div>
      </td>
      <td>${esc(v.segment)}</td>
      <td class="num"><b>${money(q.monthlyPayment)}</b></td>
      <td class="num">${money(q.down)}</td>
      <td class="num">${money(q.driveOff)}</td>
      <td>${esc(q.dealer.name)}<div class="faint">${q.dealer.distanceMi} mi</div></td>
      <td><span class="dealer-kind ${q.dealer.kind}">${esc(DEAL_KIND_LABEL[q.dealer.kind])}</span></td>
      <td class="num">${mf(q.moneyFactor)}</td>
      <td class="num">${pct(q.residualPct, 0)}</td>
      <td class="num">${q.incentives ? money(q.incentives) : '—'}</td>
    </tr>`,
    )
    .join('');

  return {
    html: `
<div class="shell page">
  ${pageHead(
    "Today's rate sheet",
    `Every model on program, quoted for <b>${esc(zip.zip)}</b> — ${esc(zip.market)} — on ${esc(longDate(dateKey))}
     at ${state.config.term} months, ${mileageLabel(state.config.milesPerYear)},
     ${state.config.downMode === 'dealer' ? 'each store\u2019s advertised offer' :
       state.config.downMode === 'zero' ? 'nothing down' : `${money(state.config.customDown)} down`}.`,
  )}

  <dl class="stat-tiles" style="margin-bottom:1.5rem">
    <div class="tile">
      <dt>Market index</dt>
      <dd>${board.index.toFixed(2)} <small class="trend ${trendClass}">${trendSign}${board.indexChange.toFixed(2)}</small></dd>
    </div>
    <div class="tile">
      <dt>Money factors</dt>
      <dd style="font-size:1rem">${board.mfChangeBps === 0 ? 'Unchanged' : `${board.mfChangeBps > 0 ? '+' : ''}${board.mfChangeBps} bps`}<small> vs. yesterday</small></dd>
    </div>
    <div class="tile"><dt>Lease cash</dt><dd>${Math.round(board.incentiveMult * 100)}<small>% of program</small></dd></div>
    <div class="tile"><dt>Lowest payment</dt><dd>${money(cheapest.q.monthlyPayment)}<small>/mo</small></dd></div>
    <div class="tile"><dt>$0-down offers</dt><dd>${signAndDrive}</dd></div>
    <div class="tile"><dt>Next refresh</dt><dd style="font-size:1rem" id="refresh-countdown">${formatCountdown(msUntilRefresh())}</dd></div>
  </dl>

  <div class="notice info" style="margin-bottom:1.25rem">
    <b>${esc(zip.city)} rules:</b> ${esc(taxNote(zip))}, applied to every monthly payment and to any
    cash down at signing. California caps the dealer documentation fee at ${money(zip.docFee)};
    DMV registration is charged on value, so it moves with the car.
    Delivery ${zip.transportFee ? money(zip.transportFee) : 'included in this market'}.
    ${zip.evCredit ? `Electric vehicles pick up a ${money(zip.evCredit)} California clean-vehicle credit.` : ''}
  </div>

  <div class="results-bar">
    <p class="muted" style="margin:0">${num(sorted.length)} models · sorted by monthly payment</p>
    <button type="button" class="btn sm" id="copy-csv">Copy this rate sheet (CSV)</button>
  </div>

  <div class="table-wrap">
    <table class="data">
      <thead>
        <tr>
          <th>Vehicle</th><th>Segment</th><th class="num">Monthly</th><th class="num">Cash up front</th>
          <th class="num">At signing</th><th>Delivering dealer</th><th>Offer</th>
          <th class="num">MF</th><th class="num">Residual</th><th class="num">Lease cash</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>

  <p class="faint" style="margin-top:1rem">
    Rates are generated from the ${esc(dateKey)} program board and expire at midnight local time.
    They are estimates for comparison, not a credit offer.
  </p>
</div>`,

    mount(root) {
      const countdown = root.querySelector('#refresh-countdown');
      const timer = setInterval(() => {
        if (!countdown.isConnected) {
          clearInterval(timer);
          return;
        }
        countdown.textContent = formatCountdown(msUntilRefresh());
      }, 1000);

      // Clipboard first: it works everywhere the app runs, including embedded
      // contexts where a page-initiated file download is blocked outright.
      const copyBtn = root.querySelector('#copy-csv');
      copyBtn?.addEventListener('click', async () => {
        const csv = csvFor(sorted, zip, dateKey);
        const done = (label) => {
          copyBtn.textContent = label;
          setTimeout(() => { copyBtn.textContent = 'Copy this rate sheet (CSV)'; }, 2400);
        };
        try {
          await navigator.clipboard.writeText(csv);
          done(`Copied ${sorted.length} rows`);
        } catch {
          // No clipboard permission — fall back to a plain-text window the
          // shopper can select and copy by hand.
          const w = window.open('', '_blank');
          if (w) {
            w.document.write(`<pre>${csv.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`);
            w.document.close();
            done('Opened in a new tab');
          } else {
            done('Copy blocked by browser');
          }
        }
      });
    },
  };
}
