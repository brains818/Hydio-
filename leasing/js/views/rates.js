// rates.js — the full daily rate sheet for the shopper's ZIP.

import { taxMethodLabel } from '../data/geo.js';
import { esc, money, moneyCents, num, pct, mf, longDate, mileageLabel } from '../lib/format.js';
import { zipGate, pageHead, vehicleTitle } from '../ui/components.js';
import { formatCountdown, msUntilRefresh } from '../lib/rates.js';

function csvFor(priced, zip, dateKey) {
  const header = [
    'date', 'zip', 'market', 'year', 'make', 'model', 'trim', 'term_months',
    'miles_per_year', 'daily_rate', 'monthly_payment', 'due_at_signing',
    'total_cost', 'money_factor', 'apr', 'residual_pct', 'selling_price', 'incentives',
  ];
  const rows = priced.map(({ v, q }) => [
    dateKey, zip.zip, zip.market, v.year, v.make, v.model, v.trim, q.term,
    q.milesPerYear, q.dailyRate.toFixed(2), q.monthlyPayment.toFixed(2), Math.round(q.driveOff),
    Math.round(q.totalCost), q.moneyFactor.toFixed(5), q.apr.toFixed(2),
    (q.residualPct * 100).toFixed(1), q.sellingPrice, q.incentives,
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

  const sorted = priced.slice().sort((a, b) => a.q.dailyRate - b.q.dailyRate);
  const cheapest = sorted[0];
  const hot = sorted.filter(({ q }) => q.isHotDeal);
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
      <td class="num"><b>${moneyCents(q.dailyRate)}</b></td>
      <td class="num">${money(q.monthlyPayment)}</td>
      <td class="num">${money(q.driveOff)}</td>
      <td class="num">${mf(q.moneyFactor)}</td>
      <td class="num">${pct(q.residualPct, 0)}</td>
      <td class="num">${q.incentives ? money(q.incentives) : '—'}</td>
      <td class="num">${q.stock.local || '—'}</td>
      <td>${q.isHotDeal ? '<span class="badge hot">Rate drop</span>' : ''}</td>
    </tr>`,
    )
    .join('');

  return {
    html: `
<div class="shell page">
  ${pageHead(
    "Today's rate sheet",
    `Every model on program, quoted for <b>${esc(zip.zip)}</b> — ${esc(zip.market)} — on ${esc(longDate(dateKey))}
     at ${state.config.term} months, ${mileageLabel(state.config.milesPerYear)}, ${money(state.config.down)} down.`,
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
    <div class="tile"><dt>Lowest daily</dt><dd>${moneyCents(cheapest.q.dailyRate)}</dd></div>
    <div class="tile"><dt>Rate drops today</dt><dd>${hot.length}</dd></div>
    <div class="tile"><dt>Next refresh</dt><dd style="font-size:1rem" id="refresh-countdown">${formatCountdown(msUntilRefresh())}</dd></div>
  </dl>

  <div class="notice info" style="margin-bottom:1.25rem">
    <b>${esc(zip.stateName)} rules:</b> ${esc(taxMethodLabel(zip.tax.method))} at ${pct(zip.tax.rate, 2)}.
    Documentation fee ${money(zip.docFee)}, title and registration ${money(zip.regFee)},
    delivery ${zip.transportFee ? money(zip.transportFee) : 'included'}.
    ${zip.evCredit ? `Electric vehicles also pick up a ${money(zip.evCredit)} state credit.` : ''}
  </div>

  <div class="results-bar">
    <p class="muted" style="margin:0">${num(sorted.length)} models · sorted by daily rate</p>
    <button type="button" class="btn sm" id="download-csv">Download this rate sheet (CSV)</button>
  </div>

  <div class="table-wrap">
    <table class="data">
      <thead>
        <tr>
          <th>Vehicle</th><th>Segment</th><th class="num">Daily</th><th class="num">Monthly</th>
          <th class="num">At signing</th><th class="num">MF</th><th class="num">Residual</th>
          <th class="num">Lease cash</th><th class="num">Local</th><th></th>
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

      root.querySelector('#download-csv')?.addEventListener('click', () => {
        const blob = new Blob([csvFor(sorted, zip, dateKey)], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `brokerlease-rates-${zip.zip}-${dateKey}.csv`;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });
    },
  };
}
