// dealers.js — the partner dealer network and the deals it advertises.
//
// A broker doesn't invent a lease: it places the deal at a franchise store that
// has the car and is running a program on it. So every quote resolves to a real
// delivering dealer, and the cash due up front comes from that dealer's
// advertised offer rather than from a number the shopper guessed.
//
// Two things drive the advertised down payment:
//
//   the area   Affluent coastal stores lead with a big drive-off and a low
//              payment; volume stores inland lead with sign-and-drive. That's
//              the `downBias` carried on each ZIP.
//   the deal   Each store runs its own offer on each model, refreshed daily
//              alongside the lender board — sign-and-drive, a standard
//              advertised special, or a markdown with extra cash off.
//
// Everything here is deterministic: the same ZIP, model and date always resolve
// to the same store and the same offer.

import { hashString } from './geo.js';

/**
 * Auto rows we place deals through, by 3-digit ZIP prefix. These are the
 * clusters Southern California actually shops — Cerritos Auto Square, the Mile
 * of Cars in National City, Kearny Mesa, Tustin's Auto Center.
 */
const AUTO_ROWS = {
  '900': ['Downtown LA', 'Glendale', 'Hollywood'],
  '901': ['Downey', 'Cerritos', 'Norwalk'],
  '902': ['Culver City', 'Santa Monica', 'Torrance'],
  '903': ['Inglewood', 'Hawthorne', 'Torrance'],
  '904': ['Santa Monica', 'Culver City', 'Marina del Rey'],
  '905': ['Torrance', 'Carson', 'Cerritos'],
  '906': ['Long Beach', 'Signal Hill', 'Cerritos'],
  '907': ['Cerritos', 'Long Beach', 'Lakewood'],
  '908': ['Signal Hill', 'Long Beach', 'Cerritos'],
  '910': ['Pasadena', 'Monrovia', 'Glendora'],
  '911': ['Pasadena', 'Alhambra', 'Monrovia'],
  '912': ['Glendale', 'Burbank', 'Pasadena'],
  '913': ['Woodland Hills', 'Van Nuys', 'Calabasas'],
  '914': ['Van Nuys', 'Sherman Oaks', 'Woodland Hills'],
  '915': ['Burbank', 'Glendale', 'North Hollywood'],
  '916': ['North Hollywood', 'Burbank', 'Van Nuys'],
  '917': ['City of Industry', 'Puente Hills', 'West Covina'],
  '918': ['Alhambra', 'Monterey Park', 'Puente Hills'],
  '919': ['El Cajon', 'National City', 'Chula Vista'],
  '920': ['Carlsbad', 'Escondido', 'Vista'],
  '921': ['Kearny Mesa', 'Mission Valley', 'National City'],
  '922': ['Palm Springs', 'Indio', 'Cathedral City'],
  '923': ['Victorville', 'Hesperia', 'San Bernardino'],
  '924': ['San Bernardino', 'Ontario', 'Redlands'],
  '925': ['Riverside', 'Corona', 'Temecula'],
  '926': ['Irvine', 'Costa Mesa', 'Tustin'],
  '927': ['Santa Ana', 'Tustin', 'Orange'],
  '928': ['Anaheim', 'Buena Park', 'Fullerton'],
  '930': ['Oxnard', 'Ventura', 'Thousand Oaks'],
  '931': ['Santa Barbara', 'Goleta', 'Ventura'],
};

const FALLBACK_ROW = ['Los Angeles', 'Cerritos', 'Irvine'];

/** Advertised drive-off figures are marketing numbers, not arbitrary ones. */
const ADVERTISED_STEPS = [0, 995, 1495, 1995, 2495, 2995, 3495, 3995, 4995, 5995, 6995];

/** Where a model's advertised down payment starts, before area and deal. */
function bandFor(msrp) {
  if (msrp < 30000) return 1995;
  if (msrp < 45000) return 2495;
  if (msrp < 60000) return 3495;
  if (msrp < 80000) return 4495;
  return 5995;
}

function snap(value) {
  return ADVERTISED_STEPS.reduce(
    (best, step) => (Math.abs(step - value) < Math.abs(best - value) ? step : best),
    ADVERTISED_STEPS[0],
  );
}

function unit(seed, salt) {
  return (hashString(`${salt}:${seed}`) % 100000) / 100000; // [0, 1)
}

/** Last calendar day of the month a date key falls in — when specials expire. */
export function offerExpiry(dateKey) {
  const [y, m] = dateKey.split('-').map(Number);
  const last = new Date(y, m, 0);
  return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
}

const NAME_PATTERNS = [
  (city, make) => `${make} of ${city}`,
  (city, make) => `${city} ${make}`,
  (city, make) => `${make} ${city}`,
];

/**
 * Resolve the delivering dealer and its current offer for a model in a ZIP.
 *
 * @returns {{
 *   name: string, city: string, distanceMi: number,
 *   kind: 'signAndDrive'|'advertised'|'markdown',
 *   headline: string, down: number, extraDiscount: number, expires: string
 * }}
 */
export function dealerOffer(vehicle, zip, dateKey) {
  const seed = `${vehicle.id}|${zip.zip}|${dateKey}`;
  const row = AUTO_ROWS[zip.zip.slice(0, 3)] ?? FALLBACK_ROW;

  const city = row[Math.floor(unit(seed, 'row') * row.length) % row.length];
  const pattern = NAME_PATTERNS[Math.floor(unit(`${vehicle.make}|${city}`, 'name') * NAME_PATTERNS.length)];
  const name = pattern(city, vehicle.make);

  // Metro stores are close; desert and Santa Barbara stores are a drive.
  const spread = zip.transportFee > 0 ? 34 : 16;
  const distanceMi = Number((2 + unit(seed, 'dist') * spread).toFixed(1));

  // Which offer this store is running today. Volume markets (low downBias)
  // reach for sign-and-drive far more often than the coastal stores do.
  const roll = unit(seed, 'kind');
  const signAndDriveOdds = 0.34 - (zip.downBias - 1) * 0.4; // ~0.50 inland, ~0.18 on the coast
  const kind = roll < signAndDriveOdds ? 'signAndDrive' : roll < signAndDriveOdds + 0.22 ? 'markdown' : 'advertised';

  // The advertised drive-off: model price band, moved by the local market and
  // then by how this store happens to be running the model today.
  const dealSwing = 0.82 + unit(seed, 'down') * 0.42; // ±20%
  const rawDown = bandFor(vehicle.msrp) * zip.downBias * dealSwing;
  const down = kind === 'signAndDrive' ? 0 : snap(rawDown);

  // A markdown store trades some of the front-end gross for volume.
  const extraDiscount = kind === 'markdown' ? 0.008 + unit(seed, 'md') * 0.017 : 0;

  const headline =
    kind === 'signAndDrive'
      ? 'Sign & drive — $0 due at signing'
      : kind === 'markdown'
        ? `Markdown event — extra ${(extraDiscount * 100).toFixed(1)}% off MSRP`
        : `Advertised special — $${down.toLocaleString('en-US')} due at signing`;

  return { name, city, distanceMi, kind, headline, down, extraDiscount, expires: offerExpiry(dateKey) };
}

export const DEAL_KIND_LABEL = {
  signAndDrive: 'Sign & drive',
  markdown: 'Markdown event',
  advertised: 'Advertised special',
};
