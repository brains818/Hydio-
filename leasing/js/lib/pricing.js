// pricing.js — lease math.
//
// Standard captive-lender lease structure:
//
//   adjusted cap cost = selling price + capitalized fees − cap cost reduction
//   depreciation/mo   = (adjusted cap cost − residual value) / term
//   rent charge/mo    = (adjusted cap cost + residual value) × money factor
//   base payment      = depreciation + rent charge
//
// California tax is then applied to each payment, and the cash due up front
// comes from the delivering dealer's advertised offer — see data/dealers.js.

import { vehicleDaily, availability, rateDateKey, marketBoard } from './rates.js';
import { registrationFee } from '../data/geo.js';
import { dealerOffer } from '../data/dealers.js';

export const TERMS = [24, 36, 39, 48];
export const MILEAGE_OPTIONS = [7500, 10000, 12000, 15000];

export const CREDIT_TIERS = [
  { id: 'tier1', label: 'Excellent', range: '720+', mf: 0 },
  { id: 'tier2', label: 'Good', range: '690–719', mf: 0.00035 },
  { id: 'tier3', label: 'Fair', range: '660–689', mf: 0.00090 },
  { id: 'tier4', label: 'Building', range: '620–659', mf: 0.00180 },
];

const RESIDUAL_BY_TERM = { 24: 0.05, 36: 0, 39: -0.015, 48: -0.075 };
const RESIDUAL_BY_MILES = { 7500: 0.02, 10000: 0.01, 12000: 0, 15000: -0.02 };
const MF_BY_TERM = { 24: 0.00005, 36: 0, 39: 0.00008, 48: 0.00020 };

/**
 * How the cash due up front is decided.
 *   dealer  take the delivering store's advertised offer (the default)
 *   zero    push everything into the payment — nothing down but the fees
 *   custom  the shopper names their own figure
 */
export const DOWN_MODES = [
  { id: 'dealer', label: 'Dealer deal' },
  { id: 'zero', label: '$0 down' },
  { id: 'custom', label: 'Custom' },
];

export const DEFAULT_CONFIG = {
  term: 36,
  milesPerYear: 12000,
  downMode: 'dealer',
  customDown: 2500,
  creditTier: 'tier1',
  colorIndex: 0,
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function creditTier(id) {
  return CREDIT_TIERS.find((t) => t.id === id) ?? CREDIT_TIERS[0];
}

/**
 * Quote a vehicle for a ZIP on a given day.
 *
 * @param {object} vehicle catalog entry
 * @param {object} zip     result of lookupZip()
 * @param {object} config  { term, milesPerYear, down, creditTier, colorIndex }
 * @param {string} dateKey rate board date
 */
export function quote(vehicle, zip, config = {}, dateKey = rateDateKey()) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const term = TERMS.includes(cfg.term) ? cfg.term : 36;
  const miles = MILEAGE_OPTIONS.includes(cfg.milesPerYear) ? cfg.milesPerYear : 12000;
  const tier = creditTier(cfg.creditTier);
  const daily = vehicleDaily(vehicle.id, dateKey);
  const board = boardFor(dateKey);
  const dealer = dealerOffer(vehicle, zip, dateKey);

  // --- selling price -------------------------------------------------------
  // Hot markets discount less; soft markets discount more. A store running a
  // markdown event puts more on the hood than its neighbours.
  const rawDiscount =
    vehicle.discount + board.discountDelta + daily.discountDelta + dealer.extraDiscount;
  const marketFactor = clamp(2 - zip.demand, 0.75, 1.3);
  const discountPct = clamp(rawDiscount * marketFactor, 0, 0.22);
  const sellingPrice = Math.round(vehicle.msrp * (1 - discountPct));

  // --- incentives ----------------------------------------------------------
  const publishedCash = Math.round(vehicle.leaseCash * board.incentiveMult);
  const dailyBonus = daily.bonus;
  const evCredit = vehicle.fuel === 'ev' ? zip.evCredit : 0;
  const incentives = publishedCash + dailyBonus + evCredit;

  // --- residual ------------------------------------------------------------
  const residualPct = clamp(
    vehicle.residual + (RESIDUAL_BY_TERM[term] ?? 0) + (RESIDUAL_BY_MILES[miles] ?? 0),
    0.18,
    0.85,
  );
  const residualValue = Math.round(vehicle.msrp * residualPct);

  // --- money factor --------------------------------------------------------
  const regionMf = (zip.demand - 1) * 0.0005;
  const moneyFactor = Math.max(
    0.00020,
    Number((vehicle.mf + board.mfDelta + daily.mfDelta + tier.mf + (MF_BY_TERM[term] ?? 0) + regionMf).toFixed(6)),
  );
  const apr = moneyFactor * 2400;

  // --- capitalized cost ----------------------------------------------------
  // The default cash up front is whatever the delivering store advertises for
  // this model in this market today.
  const downMode = DOWN_MODES.some((m) => m.id === cfg.downMode) ? cfg.downMode : 'dealer';
  const down = downMode === 'zero'
    ? 0
    : downMode === 'custom'
      ? Math.max(0, Math.round(cfg.customDown || 0))
      : dealer.down;
  const grossCap = sellingPrice + vehicle.acqFee; // acquisition fee capitalized
  const capReduction = down + incentives;
  const adjustedCap = Math.max(residualValue * 1.02, grossCap - capReduction);

  const depreciation = (adjustedCap - residualValue) / term;
  const rentCharge = (adjustedCap + residualValue) * moneyFactor;
  const basePayment = depreciation + rentCharge;

  // --- tax -----------------------------------------------------------------
  // California taxes each monthly payment at the district rate, and taxes any
  // capitalized cost reduction separately at signing.
  const { rate } = zip.tax;
  const monthlyTax = basePayment * rate;
  const upfrontTax = down * rate;

  const monthlyPayment = basePayment + monthlyTax;

  // --- due at signing ------------------------------------------------------
  const regFee = registrationFee(sellingPrice);
  const govFees = zip.docFee + regFee;
  const driveOff =
    monthlyPayment + down + govFees + zip.transportFee + upfrontTax;

  const totalPayments = monthlyPayment * term;
  const totalCost = driveOff + monthlyPayment * (term - 1) + vehicle.dispFee;

  const stock = availability(vehicle.id, zip, dateKey);

  return {
    vehicleId: vehicle.id,
    dateKey,
    zip: zip.zip,
    term,
    milesPerYear: miles,
    creditTier: tier,
    color: vehicle.colors[clamp(cfg.colorIndex, 0, Math.max(0, vehicle.colors.length - 1))] ?? ['Standard', '#5a6570'],

    msrp: vehicle.msrp,
    discountPct,
    discount: vehicle.msrp - sellingPrice,
    sellingPrice,

    publishedCash,
    dailyBonus,
    evCredit,
    incentives,

    residualPct,
    residualValue,
    moneyFactor,
    apr,

    acqFee: vehicle.acqFee,
    dispFee: vehicle.dispFee,
    docFee: zip.docFee,
    regFee,
    transportFee: zip.transportFee,
    govFees,

    dealer,
    down,
    downMode,
    adjustedCap,
    depreciation,
    rentCharge,
    basePayment,
    monthlyTax,
    upfrontTax,
    taxRate: rate,
    taxCity: zip.city,
    monthlyPayment,

    driveOff,
    totalPayments,
    totalCost,
    milesIncluded: (miles * term) / 12,
    costPerMile: totalCost / ((miles * term) / 12),

    stock,
    isHotDeal: daily.hot,
  };
}

// Small memo so a grid of 36 cards doesn't rebuild the national board 36 times.
const boardCache = new Map();
function boardFor(dateKey) {
  if (!boardCache.has(dateKey)) boardCache.set(dateKey, marketBoard(dateKey));
  return boardCache.get(dateKey);
}

/** Cheapest-first sort helpers used by the browse view. */
export const SORTS = [
  { id: 'monthly', label: 'Monthly payment: low to high', cmp: (a, b) => a.q.monthlyPayment - b.q.monthlyPayment },
  { id: 'monthly-desc', label: 'Monthly payment: high to low', cmp: (a, b) => b.q.monthlyPayment - a.q.monthlyPayment },
  { id: 'driveoff', label: 'Due at signing: low to high', cmp: (a, b) => a.q.driveOff - b.q.driveOff },
  { id: 'total', label: 'Total cost of lease: low to high', cmp: (a, b) => a.q.totalCost - b.q.totalCost },
  { id: 'popular', label: 'Most popular', cmp: (a, b) => b.v.popularity - a.v.popularity },
  { id: 'msrp', label: 'MSRP: high to low', cmp: (a, b) => b.v.msrp - a.v.msrp },
];
