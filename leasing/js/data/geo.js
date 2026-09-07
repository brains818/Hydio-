// geo.js — ZIP code resolution, per-state lease tax rules, and metro demand data.
//
// A real deployment would hit a ZIP database + a tax service. To keep this app
// buildless and offline-capable, ZIP codes are resolved from published USPS
// 3-digit prefix ranges, and tax/fee figures are realistic-but-illustrative
// estimates. Every number the app shows is labelled as an estimate.

/** Ordered USPS 3-digit ZIP prefix ranges → USPS state code. */
const PREFIX_RANGES = [
  [5, 5, 'NY'], [6, 9, 'PR'], [10, 27, 'MA'], [28, 29, 'RI'], [30, 38, 'NH'],
  [39, 49, 'ME'], [50, 59, 'VT'], [60, 69, 'CT'], [70, 89, 'NJ'],
  [100, 149, 'NY'], [150, 196, 'PA'], [197, 199, 'DE'], [200, 200, 'DC'],
  [201, 201, 'VA'], [202, 205, 'DC'], [206, 219, 'MD'], [220, 246, 'VA'],
  [247, 268, 'WV'], [270, 289, 'NC'], [290, 299, 'SC'], [300, 319, 'GA'],
  [320, 339, 'FL'], [341, 342, 'FL'], [344, 344, 'FL'], [346, 347, 'FL'],
  [349, 349, 'FL'], [350, 369, 'AL'], [370, 385, 'TN'], [386, 397, 'MS'],
  [398, 399, 'GA'], [400, 427, 'KY'], [430, 459, 'OH'], [460, 479, 'IN'],
  [480, 499, 'MI'], [500, 528, 'IA'], [530, 549, 'WI'], [550, 567, 'MN'],
  [570, 577, 'SD'], [580, 588, 'ND'], [590, 599, 'MT'], [600, 629, 'IL'],
  [630, 658, 'MO'], [660, 679, 'KS'], [680, 693, 'NE'], [700, 714, 'LA'],
  [716, 729, 'AR'], [730, 732, 'OK'], [733, 733, 'TX'], [734, 749, 'OK'],
  [750, 799, 'TX'], [800, 816, 'CO'], [820, 831, 'WY'], [832, 838, 'ID'],
  [840, 847, 'UT'], [850, 865, 'AZ'], [870, 884, 'NM'], [889, 898, 'NV'],
  [900, 961, 'CA'], [967, 968, 'HI'], [970, 979, 'OR'], [980, 994, 'WA'],
  [995, 999, 'AK'],
];

/**
 * How a state taxes a vehicle lease. This genuinely differs state to state and
 * is one of the biggest reasons the same car costs different amounts per day
 * in two ZIP codes.
 *
 *  - `monthly`         tax is added to each monthly payment (most states)
 *  - `upfrontPayments` the sum of all payments is taxed at signing (NY, NJ, OH…)
 *  - `upfrontPrice`    the full vehicle price is taxed at signing (TX, GA TAVT)
 *  - `none`            no sales tax on the lease (NH, MT, OR, DE, AK)
 *
 * `rate` is a blended state + typical-local rate. `doc` is a typical dealer
 * documentation fee (capped by law in some states). `reg` is title +
 * registration + plates. `evCredit` is a state-level lease incentive that
 * captive lenders normally pass through as a capitalized cost reduction.
 */
const STATES = {
  AK: { name: 'Alaska',        rate: 0.000, method: 'none',            doc: 200, reg: 200, evCredit: 0 },
  AL: { name: 'Alabama',       rate: 0.030, method: 'monthly',         doc: 489, reg: 105, evCredit: 0 },
  AR: { name: 'Arkansas',      rate: 0.094, method: 'monthly',         doc: 129, reg: 105, evCredit: 0 },
  AZ: { name: 'Arizona',       rate: 0.083, method: 'monthly',         doc: 499, reg: 130, evCredit: 0 },
  CA: { name: 'California',    rate: 0.0925, method: 'monthly',        doc: 85,  reg: 425, evCredit: 1000 },
  CO: { name: 'Colorado',      rate: 0.081, method: 'monthly',         doc: 699, reg: 385, evCredit: 1500 },
  CT: { name: 'Connecticut',   rate: 0.0635, method: 'monthly',        doc: 599, reg: 235, evCredit: 750 },
  DC: { name: 'District of Columbia', rate: 0.06, method: 'monthly',   doc: 300, reg: 235, evCredit: 0 },
  DE: { name: 'Delaware',      rate: 0.0425, method: 'upfrontPrice',   doc: 292, reg: 130, evCredit: 1000 },
  FL: { name: 'Florida',       rate: 0.070, method: 'monthly',         doc: 899, reg: 400, evCredit: 0 },
  GA: { name: 'Georgia',       rate: 0.070, method: 'upfrontPrice',    doc: 699, reg: 100, evCredit: 0 },
  HI: { name: 'Hawaii',        rate: 0.045, method: 'monthly',         doc: 295, reg: 250, evCredit: 0 },
  IA: { name: 'Iowa',          rate: 0.060, method: 'upfrontPayments', doc: 180, reg: 175, evCredit: 0 },
  ID: { name: 'Idaho',         rate: 0.060, method: 'monthly',         doc: 399, reg: 140, evCredit: 0 },
  IL: { name: 'Illinois',      rate: 0.0875, method: 'monthly',        doc: 358, reg: 306, evCredit: 0 },
  IN: { name: 'Indiana',       rate: 0.070, method: 'monthly',         doc: 250, reg: 130, evCredit: 0 },
  KS: { name: 'Kansas',        rate: 0.087, method: 'monthly',         doc: 399, reg: 145, evCredit: 0 },
  KY: { name: 'Kentucky',      rate: 0.060, method: 'monthly',         doc: 450, reg: 120, evCredit: 0 },
  LA: { name: 'Louisiana',     rate: 0.0945, method: 'monthly',        doc: 350, reg: 130, evCredit: 0 },
  MA: { name: 'Massachusetts', rate: 0.0625, method: 'monthly',        doc: 599, reg: 135, evCredit: 3500 },
  MD: { name: 'Maryland',      rate: 0.060, method: 'upfrontPrice',    doc: 500, reg: 187, evCredit: 1000 },
  ME: { name: 'Maine',         rate: 0.055, method: 'monthly',         doc: 499, reg: 130, evCredit: 2000 },
  MI: { name: 'Michigan',      rate: 0.060, method: 'monthly',         doc: 260, reg: 175, evCredit: 0 },
  MN: { name: 'Minnesota',     rate: 0.0788, method: 'upfrontPayments',doc: 125, reg: 250, evCredit: 0 },
  MO: { name: 'Missouri',      rate: 0.081, method: 'monthly',         doc: 500, reg: 160, evCredit: 0 },
  MS: { name: 'Mississippi',   rate: 0.070, method: 'monthly',         doc: 399, reg: 130, evCredit: 0 },
  MT: { name: 'Montana',       rate: 0.000, method: 'none',            doc: 299, reg: 220, evCredit: 0 },
  NC: { name: 'North Carolina',rate: 0.030, method: 'monthly',         doc: 799, reg: 130, evCredit: 0 },
  ND: { name: 'North Dakota',  rate: 0.070, method: 'monthly',         doc: 299, reg: 120, evCredit: 0 },
  NE: { name: 'Nebraska',      rate: 0.070, method: 'monthly',         doc: 299, reg: 145, evCredit: 0 },
  NH: { name: 'New Hampshire', rate: 0.000, method: 'none',            doc: 449, reg: 175, evCredit: 0 },
  NJ: { name: 'New Jersey',    rate: 0.06625, method: 'upfrontPayments', doc: 599, reg: 175, evCredit: 2000 },
  NM: { name: 'New Mexico',    rate: 0.0513, method: 'monthly',        doc: 339, reg: 120, evCredit: 0 },
  NV: { name: 'Nevada',        rate: 0.0838, method: 'monthly',        doc: 499, reg: 330, evCredit: 0 },
  NY: { name: 'New York',      rate: 0.08375, method: 'upfrontPayments', doc: 175, reg: 260, evCredit: 2000 },
  OH: { name: 'Ohio',          rate: 0.0725, method: 'upfrontPayments',doc: 250, reg: 135, evCredit: 0 },
  OK: { name: 'Oklahoma',      rate: 0.0895, method: 'monthly',        doc: 299, reg: 130, evCredit: 0 },
  OR: { name: 'Oregon',        rate: 0.000, method: 'none',            doc: 150, reg: 290, evCredit: 2500 },
  PA: { name: 'Pennsylvania',  rate: 0.070, method: 'monthly',         doc: 449, reg: 185, evCredit: 1000 },
  PR: { name: 'Puerto Rico',   rate: 0.115, method: 'monthly',         doc: 300, reg: 150, evCredit: 0 },
  RI: { name: 'Rhode Island',  rate: 0.070, method: 'monthly',         doc: 379, reg: 165, evCredit: 1500 },
  SC: { name: 'South Carolina',rate: 0.050, method: 'monthly',         doc: 499, reg: 120, evCredit: 0 },
  SD: { name: 'South Dakota',  rate: 0.065, method: 'monthly',         doc: 299, reg: 120, evCredit: 0 },
  TN: { name: 'Tennessee',     rate: 0.0955, method: 'monthly',        doc: 599, reg: 120, evCredit: 0 },
  TX: { name: 'Texas',         rate: 0.0625, method: 'upfrontPrice',   doc: 225, reg: 190, evCredit: 0 },
  UT: { name: 'Utah',          rate: 0.0720, method: 'monthly',        doc: 399, reg: 155, evCredit: 0 },
  VA: { name: 'Virginia',      rate: 0.0530, method: 'monthly',        doc: 799, reg: 165, evCredit: 0 },
  VT: { name: 'Vermont',       rate: 0.060, method: 'monthly',         doc: 199, reg: 140, evCredit: 1500 },
  WA: { name: 'Washington',    rate: 0.1010, method: 'monthly',        doc: 200, reg: 340, evCredit: 0 },
  WI: { name: 'Wisconsin',     rate: 0.055, method: 'monthly',         doc: 299, reg: 175, evCredit: 0 },
  WV: { name: 'West Virginia', rate: 0.060, method: 'monthly',         doc: 199, reg: 130, evCredit: 0 },
  WY: { name: 'Wyoming',       rate: 0.060, method: 'monthly',         doc: 500, reg: 130, evCredit: 0 },
};

/**
 * Metro markets keyed by 3-digit ZIP prefix.
 *
 *  - `demand`    >1 means a hot market: dealers discount less off MSRP.
 *  - `supply`    scales how many matching units sit within range of the ZIP.
 *  - `transport` typical delivery charge from the nearest partner dealer.
 */
const METROS = {
  '100': ['New York, NY',      1.09, 1.25, 0],   '104': ['Bronx, NY', 1.07, 1.15, 0],
  '112': ['Brooklyn, NY',      1.08, 1.20, 0],   '113': ['Queens, NY', 1.07, 1.20, 0],
  '070': ['Newark, NJ',        1.05, 1.15, 0],   '076': ['Bergen County, NJ', 1.06, 1.10, 0],
  '021': ['Boston, MA',        1.06, 1.05, 0],   '191': ['Philadelphia, PA', 1.03, 1.05, 0],
  '208': ['Bethesda, MD',      1.04, 1.00, 0],   '223': ['Northern Virginia', 1.04, 1.05, 0],
  '300': ['Atlanta, GA',       1.02, 1.20, 0],   '331': ['Miami, FL', 1.05, 1.20, 0],
  '328': ['Orlando, FL',       1.01, 1.10, 0],   '337': ['Tampa, FL', 1.01, 1.10, 0],
  '282': ['Charlotte, NC',     1.00, 1.00, 95 ], '372': ['Nashville, TN', 1.02, 1.00, 95 ],
  '432': ['Columbus, OH',      0.98, 1.00, 95 ], '441': ['Cleveland, OH', 0.97, 1.00, 95 ],
  '482': ['Detroit, MI',       0.97, 1.20, 0],   '606': ['Chicago, IL', 1.03, 1.20, 0],
  '532': ['Milwaukee, WI',     0.98, 0.95, 95 ], '554': ['Minneapolis, MN', 1.00, 1.00, 95 ],
  '631': ['St. Louis, MO',     0.97, 0.95, 95 ], '641': ['Kansas City, MO', 0.98, 0.95, 95 ],
  '752': ['Dallas, TX',        1.02, 1.25, 0],   '770': ['Houston, TX', 1.02, 1.25, 0],
  '787': ['Austin, TX',        1.04, 1.05, 0],   '782': ['San Antonio, TX', 1.00, 1.05, 0],
  '802': ['Denver, CO',        1.03, 1.05, 0],   '841': ['Salt Lake City, UT', 1.00, 0.95, 95 ],
  '850': ['Phoenix, AZ',       1.01, 1.15, 0],   '857': ['Tucson, AZ', 0.99, 0.90, 125],
  '891': ['Las Vegas, NV',     1.01, 1.00, 95 ], '870': ['Albuquerque, NM', 0.98, 0.85, 145],
  '900': ['Los Angeles, CA',   1.07, 1.30, 0],   '902': ['Beverly Hills, CA', 1.09, 1.15, 0],
  '926': ['Orange County, CA', 1.06, 1.20, 0],   '921': ['San Diego, CA', 1.05, 1.15, 0],
  '941': ['San Francisco, CA', 1.08, 1.10, 0],   '950': ['San Jose, CA', 1.07, 1.10, 0],
  '958': ['Sacramento, CA',    1.02, 1.05, 0],   '972': ['Portland, OR', 1.02, 1.00, 95 ],
  '981': ['Seattle, WA',       1.05, 1.10, 0],   '835': ['Boise, ID', 0.99, 0.85, 145],
  '968': ['Honolulu, HI',      1.06, 0.70, 495], '995': ['Anchorage, AK', 1.02, 0.60, 795],
};

const RURAL_TRANSPORT = 195;

/** Deterministic 32-bit string hash — same ZIP always yields the same result. */
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

export function isValidZip(zip) {
  return /^\d{5}$/.test(String(zip ?? '').trim());
}

function stateForPrefix(prefix) {
  for (const [lo, hi, code] of PREFIX_RANGES) {
    if (prefix >= lo && prefix <= hi) return code;
  }
  return null;
}

/**
 * Resolve a 5-digit ZIP into everything the pricing engine needs.
 * Returns `null` for ZIPs that fall outside any serviced prefix range
 * (military APO/FPO ranges, unassigned prefixes).
 */
export function lookupZip(zip) {
  const clean = String(zip ?? '').trim();
  if (!isValidZip(clean)) return null;

  const prefix = clean.slice(0, 3);
  const stateCode = stateForPrefix(Number(prefix));
  if (!stateCode || !STATES[stateCode]) return null;

  const metro = METROS[prefix];
  const state = STATES[stateCode];
  const seed = hashString(`zip:${clean}`);

  // ZIPs inside a metro prefix still vary a little from each other — a dealer
  // three towns over prices differently than one downtown.
  const jitter = ((seed % 1000) / 1000 - 0.5) * 0.02; // ±1%

  return {
    zip: clean,
    stateCode,
    stateName: state.name,
    market: metro ? metro[0] : `${state.name} (outlying market)`,
    isMetro: Boolean(metro),
    demand: Number(((metro ? metro[1] : 0.96) + jitter).toFixed(4)),
    supply: metro ? metro[2] : 0.75,
    transportFee: metro ? metro[3] : RURAL_TRANSPORT,
    tax: { rate: state.rate, method: state.method },
    docFee: state.doc,
    regFee: state.reg,
    evCredit: state.evCredit,
    seed,
  };
}

export function taxMethodLabel(method) {
  switch (method) {
    case 'monthly': return 'Tax applied to each monthly payment';
    case 'upfrontPayments': return 'Tax on the sum of all payments, due at signing';
    case 'upfrontPrice': return 'Tax on the full vehicle price, due at signing';
    default: return 'No sales tax on vehicle leases';
  }
}

/** A handful of ZIPs used for the "try one of these" shortcuts on the home page. */
export const SAMPLE_ZIPS = ['10011', '90210', '60614', '33139', '78704', '98109'];

export const SERVICED_STATE_COUNT = Object.keys(STATES).length;
