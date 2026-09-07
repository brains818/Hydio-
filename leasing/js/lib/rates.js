// rates.js — the daily rate board.
//
// Lease programs really do move: captive lenders publish money factors,
// residuals and lease cash on a rolling basis, and brokers requote every
// morning. This module produces a deterministic "market index" keyed to the
// calendar date, so every shopper looking on the same day in the same ZIP sees
// exactly the same numbers, and tomorrow's board differs from today's.

import { hashString } from '../data/geo.js';

const MS_PER_DAY = 86_400_000;

/** Local-calendar date key, e.g. "2026-09-07". */
export function rateDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function previousDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return rateDateKey(new Date(y, m - 1, d - 1));
}

/** Milliseconds until the board refreshes (local midnight). */
export function msUntilRefresh(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return next.getTime() - now.getTime();
}

function unit(seed, salt) {
  return (hashString(`${salt}:${seed}`) % 100000) / 100000; // [0, 1)
}

/**
 * The national board for a given day.
 *   mfDelta        shift applied to every money factor (±0.00022 ≈ ±0.53% APR)
 *   incentiveMult  multiplier on published lease cash (0.7 – 1.45)
 *   discountDelta  extra/less dealer discount available off MSRP (±1.6%)
 *   index          a 100-based headline number for the ticker
 */
export function marketBoard(dateKey = rateDateKey()) {
  const a = unit(dateKey, 'mf');
  const b = unit(dateKey, 'cash');
  const c = unit(dateKey, 'disc');

  const mfDelta = Number(((a - 0.5) * 0.00044).toFixed(6));
  const incentiveMult = Number((0.7 + b * 0.75).toFixed(3));
  const discountDelta = Number(((c - 0.45) * 0.032).toFixed(4));
  const index = Number((100 + (a - 0.5) * 6.4 - (b - 0.5) * 2.6).toFixed(2));

  return { dateKey, mfDelta, incentiveMult, discountDelta, index };
}

/** Today's board plus how it moved against yesterday, for the rate ticker. */
export function boardWithTrend(dateKey = rateDateKey()) {
  const today = marketBoard(dateKey);
  const yesterday = marketBoard(previousDateKey(dateKey));
  return {
    ...today,
    previousIndex: yesterday.index,
    indexChange: Number((today.index - yesterday.index).toFixed(2)),
    mfChangeBps: Math.round((today.mfDelta - yesterday.mfDelta) * 2400 * 100),
  };
}

/**
 * Per-vehicle movement layered on top of the national board — the reason one
 * model is a standout deal today and an ordinary one tomorrow.
 */
export function vehicleDaily(vehicleId, dateKey = rateDateKey()) {
  const seed = `${vehicleId}|${dateKey}`;
  const mfDelta = Number(((unit(seed, 'vmf') - 0.5) * 0.0003).toFixed(6));
  const roll = unit(seed, 'bonus');
  const bonus = roll > 0.88 ? 1500 : roll > 0.74 ? 1000 : roll > 0.55 ? 500 : roll > 0.36 ? 250 : 0;
  const discountDelta = Number(((unit(seed, 'vdisc') - 0.5) * 0.024).toFixed(4));
  return { mfDelta, bonus, discountDelta, hot: bonus >= 1000 };
}

/**
 * Deterministic local inventory for a ZIP, scaled by that market's supply.
 * Returns units within 25 miles, the wider regional pool, and a delivery ETA.
 */
export function availability(vehicleId, zipInfo, dateKey = rateDateKey()) {
  const seed = `${vehicleId}|${zipInfo.zip}|${dateKey}`;
  const base = unit(seed, 'stock');
  const local = Math.max(0, Math.round(base * 11 * zipInfo.supply));
  const regional = local + Math.round(unit(seed, 'region') * 26 * zipInfo.supply) + 3;
  const etaBase = local > 0 ? 2 : zipInfo.isMetro ? 5 : 8;
  const eta = etaBase + Math.round(unit(seed, 'eta') * 4);
  return { local, regional, etaDays: eta, inStock: local > 0 };
}

/** Human-friendly "rates refresh in 4h 12m". */
export function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export { MS_PER_DAY };
