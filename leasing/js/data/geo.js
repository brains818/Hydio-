// geo.js — Southern California service area: ZIP resolution, district sales
// tax, and submarket data.
//
// This brokerage serves Southern California only: Los Angeles, Orange, San
// Diego, Riverside, San Bernardino, Imperial, Ventura and Santa Barbara
// counties. ZIPs outside that footprint are declined rather than quoted.
//
// Because every market here is in California, the *method* of taxing a lease is
// uniform — the state taxes each monthly payment, plus any capitalized cost
// reduction at signing. What still varies sharply, ZIP by ZIP, is the district
// rate: a statewide 7.25% base plus local district add-ons that reach 10.25% in
// much of Los Angeles County. Two dealers twenty minutes apart can be three
// points apart on tax.
//
// Rates and fees are realistic estimates modelled from published schedules,
// current to the 2026 program year. They are not tax advice.

/** Statewide California figures. */
const CA = {
  baseTaxRate: 0.0725,
  docFeeCap: 85, // capped by California law
  registrationBase: 180, // title, plates, CHP and county fees
  vlfRate: 0.0065, // vehicle licence fee, charged on value
  evCredit: 1000, // clean-vehicle lease credit passed through by the lender
};

/**
 * Submarkets keyed by 3-digit ZIP prefix.
 *   rate      district sales-tax rate where the city isn't listed below
 *   demand    >1 is a hot market: dealers discount less off MSRP
 *   supply    scales how many matching units sit within range
 *   transport delivery charge from the nearest partner dealer
 *   downBias  how much cash local dealers advertise up front — affluent
 *             coastal stores lead with a big drive-off, volume inland stores
 *             lead with sign-and-drive
 */
const REGIONS = {
  '900': ['Central Los Angeles', 'Los Angeles', 0.095, 1.06, 1.25, 0, 1.0],
  '901': ['Southeast Los Angeles', 'Los Angeles', 0.1025, 1.03, 1.15, 0, 0.75],
  '902': ['West & South Los Angeles', 'Los Angeles', 0.095, 1.08, 1.15, 0, 1.3],
  '903': ['Inglewood & Hawthorne', 'Los Angeles', 0.10, 1.04, 1.10, 0, 0.8],
  '904': ['Santa Monica & West LA', 'Los Angeles', 0.0975, 1.09, 1.10, 0, 1.3],
  '905': ['South Bay', 'Los Angeles', 0.0975, 1.06, 1.15, 0, 1.1],
  '906': ['Long Beach', 'Los Angeles', 0.1025, 1.04, 1.20, 0, 0.95],
  '907': ['Long Beach & Lakewood', 'Los Angeles', 0.1025, 1.03, 1.15, 0, 0.9],
  '908': ['Long Beach & Signal Hill', 'Los Angeles', 0.1025, 1.03, 1.10, 0, 0.9],
  '910': ['Pasadena & Foothills', 'Los Angeles', 0.1025, 1.05, 1.05, 0, 1.2],
  '911': ['Pasadena', 'Los Angeles', 0.1025, 1.05, 1.05, 0, 1.2],
  '912': ['Glendale', 'Los Angeles', 0.1025, 1.05, 1.05, 0, 1.15],
  '913': ['West San Fernando Valley', 'Los Angeles', 0.095, 1.05, 1.15, 0, 1.1],
  '914': ['San Fernando Valley', 'Los Angeles', 0.095, 1.05, 1.15, 0, 1.0],
  '915': ['Burbank', 'Los Angeles', 0.1025, 1.05, 1.05, 0, 1.15],
  '916': ['North Hollywood', 'Los Angeles', 0.095, 1.05, 1.05, 0, 0.95],
  '917': ['San Gabriel Valley', 'Los Angeles', 0.10, 1.03, 1.10, 0, 0.85],
  '918': ['Alhambra & Monterey Park', 'Los Angeles', 0.10, 1.03, 1.05, 0, 0.85],
  '919': ['East & South San Diego County', 'San Diego', 0.0775, 1.02, 1.00, 0, 0.85],
  '920': ['North San Diego County', 'San Diego', 0.0775, 1.03, 1.00, 0, 1.1],
  '921': ['San Diego', 'San Diego', 0.0775, 1.05, 1.15, 0, 1.05],
  '922': ['Coachella Valley & Imperial', 'Riverside', 0.0875, 0.98, 0.75, 195, 0.75],
  '923': ['High Desert', 'San Bernardino', 0.0775, 0.97, 0.85, 125, 0.7],
  '924': ['San Bernardino & Inland Valley', 'San Bernardino', 0.0775, 0.98, 0.95, 95, 0.75],
  '925': ['Riverside & Temecula Valley', 'Riverside', 0.0775, 1.00, 1.00, 95, 0.8],
  '926': ['Central Orange County', 'Orange', 0.0775, 1.06, 1.20, 0, 1.25],
  '927': ['Santa Ana & Tustin', 'Orange', 0.0925, 1.04, 1.10, 0, 0.9],
  '928': ['North Orange County', 'Orange', 0.0775, 1.04, 1.15, 0, 1.0],
  '930': ['Ventura County', 'Ventura', 0.0725, 1.02, 0.95, 95, 1.05],
  '931': ['Santa Barbara', 'Santa Barbara', 0.0775, 1.03, 0.80, 145, 1.2],
};

/**
 * City-level district tax rates, scanned in order — **first match wins**, so
 * narrow entries are listed before the broad ones they sit inside. Ranges are
 * inclusive on the 5-digit ZIP. A fourth element overrides the submarket's
 * county, for the prefixes that straddle a county line; a fifth overrides its
 * downBias, for the prefixes that mix very different neighbourhoods — 902xx
 * runs from Beverly Hills to South Gate.
 */
const CITIES = [
  // --- Los Angeles County, coastal and Westside
  ['Santa Monica', 0.1025, [[90401, 90411]]],
  ['Culver City', 0.1025, [[90230, 90233]]],
  ['Beverly Hills', 0.095, [[90209, 90213]], null, 1.40],
  ['El Segundo', 0.095, [[90245, 90245]]],
  ['Manhattan Beach', 0.095, [[90266, 90267]]],
  ['Hermosa Beach', 0.0975, [[90254, 90254]]],
  ['Redondo Beach', 0.095, [[90277, 90278]]],
  ['Malibu', 0.095, [[90263, 90265]], null, 1.35],
  ['Inglewood', 0.10, [[90301, 90312]]],
  ['Hawthorne', 0.1025, [[90250, 90251]], null, 0.80],
  ['Gardena', 0.1025, [[90247, 90249]], null, 0.85],
  ['Torrance', 0.10, [[90501, 90510]]],
  ['Carson', 0.1025, [[90745, 90749]], null, 0.90],
  ['San Pedro', 0.095, [[90731, 90734]]],

  // --- Los Angeles County, south and southeast
  ['Long Beach', 0.1025, [[90801, 90899]]],
  ['Lakewood', 0.1025, [[90711, 90716]]],
  ['Compton', 0.1025, [[90220, 90224]], null, 0.70],
  ['Downey', 0.10, [[90239, 90242]]],
  ['Norwalk', 0.1025, [[90650, 90652]]],
  ['Whittier', 0.1025, [[90601, 90610]]],
  ['Santa Fe Springs', 0.105, [[90670, 90671]]],
  ['La Habra', 0.0825, [[90631, 90633]], 'Orange'],
  ['Cerritos', 0.0975, [[90703, 90704]]],
  ['Huntington Park', 0.1025, [[90255, 90255]], null, 0.70],
  ['South Gate', 0.1025, [[90280, 90280]], null, 0.70],

  // --- Los Angeles County, valleys and foothills
  ['Pasadena', 0.1025, [[91101, 91189]]],
  ['Glendale', 0.1025, [[91201, 91226]]],
  ['Burbank', 0.1025, [[91501, 91523]]],
  // Santa Clarita skips 91358–91362, which is Thousand Oaks in Ventura County.
  ['Santa Clarita', 0.095, [[91321, 91321], [91350, 91357], [91380, 91390]]],
  ['Pomona', 0.1025, [[91766, 91769]]],
  ['West Covina', 0.10, [[91790, 91793]]],
  ['El Monte', 0.10, [[91731, 91735]]],
  ['Alhambra', 0.10, [[91801, 91804]]],
  ['Monterey Park', 0.10, [[91754, 91756]]],
  ['Arcadia', 0.1025, [[91006, 91007]]],
  ['Glendora', 0.1025, [[91740, 91741]]],

  // --- Orange County
  ['Costa Mesa', 0.0775, [[92626, 92628]]],
  ['Newport Beach', 0.0775, [[92625, 92625], [92629, 92629], [92657, 92663]]],
  ['Irvine', 0.0775, [[92602, 92604], [92606, 92606], [92612, 92612], [92614, 92614],
                     [92616, 92620], [92697, 92697], [92709, 92710], [92713, 92720]]],
  ['Huntington Beach', 0.0775, [[92605, 92605], [92615, 92615], [92646, 92649]]],
  ['Fountain Valley', 0.0875, [[92708, 92708], [92728, 92728]]],
  ['Westminster', 0.0875, [[92683, 92685]]],
  ['Garden Grove', 0.0875, [[92840, 92846]]],
  ['Stanton', 0.0875, [[92680, 92680]]],
  ['Seal Beach', 0.0875, [[90740, 90740]], 'Orange'],
  ['Los Alamitos', 0.0775, [[90720, 90721]], 'Orange'],
  ['La Palma', 0.0875, [[90623, 90623]], 'Orange'],
  ['Cypress', 0.0775, [[90630, 90630]], 'Orange'],
  ['Tustin', 0.0775, [[92780, 92782]]],
  ['Santa Ana', 0.0925, [[92701, 92707], [92711, 92712], [92735, 92735], [92799, 92799]]],
  ['Mission Viejo', 0.0775, [[92690, 92694]]],
  ['Laguna Beach', 0.0775, [[92651, 92652]]],
  ['Anaheim', 0.0775, [[92801, 92825]]],
  ['Fullerton', 0.0775, [[92831, 92838]]],
  ['Orange', 0.0775, [[92856, 92869]]],
  ['Buena Park', 0.0775, [[90620, 90622]], 'Orange'],

  // --- San Diego County
  ['Chula Vista', 0.0875, [[91909, 91915]]],
  ['National City', 0.0875, [[91950, 91951]]],
  ['Imperial Beach', 0.0875, [[91932, 91933]]],
  ['La Mesa', 0.085, [[91941, 91944]]],
  ['El Cajon', 0.0825, [[92019, 92022]]],
  ['Santee', 0.0775, [[92071, 92072]]],
  ['Oceanside', 0.0825, [[92049, 92058]]],
  ['Vista', 0.0825, [[92081, 92085]]],
  ['Del Mar', 0.0875, [[92014, 92014]]],
  ['Solana Beach', 0.0875, [[92075, 92075]]],
  ['Encinitas', 0.0775, [[92023, 92024]]],
  ['Carlsbad', 0.0775, [[92008, 92013]]],
  ['Escondido', 0.0775, [[92025, 92046]]],
  ['San Marcos', 0.0775, [[92069, 92069], [92078, 92079]]],
  ['San Diego', 0.0775, [[92101, 92199]]],

  // --- Riverside County
  ['Palm Springs', 0.0925, [[92262, 92264]]],
  ['Cathedral City', 0.0925, [[92234, 92235]]],
  ['Palm Desert', 0.0775, [[92210, 92211]]],
  ['Indio', 0.0875, [[92201, 92203]]],
  ['Coachella', 0.0875, [[92236, 92236]]],
  ['La Quinta', 0.0875, [[92247, 92248], [92253, 92253]]],
  ['Riverside', 0.0875, [[92501, 92522]]],
  ['Corona', 0.0875, [[92877, 92883]], 'Riverside'],
  ['Temecula', 0.0875, [[92589, 92593]]],
  ['Murrieta', 0.0875, [[92562, 92564]]],
  ['Menifee', 0.0875, [[92584, 92587]]],
  ['Hemet', 0.0875, [[92543, 92546]]],
  ['Moreno Valley', 0.0775, [[92551, 92557]]],

  // --- San Bernardino County
  ['San Bernardino', 0.0875, [[92401, 92427]]],
  ['Ontario', 0.0875, [[91758, 91762]], 'San Bernardino'],
  ['Montclair', 0.09, [[91763, 91763]], 'San Bernardino'],
  ['Chino', 0.0775, [[91708, 91710]], 'San Bernardino'],
  ['Rancho Cucamonga', 0.0775, [[91701, 91701], [91729, 91730], [91737, 91737],
                                [91739, 91739]], 'San Bernardino'],
  ['Fontana', 0.0775, [[92331, 92337]]],
  ['Redlands', 0.0875, [[92373, 92375]]],
  ['Victorville', 0.0875, [[92392, 92395]]],

  // --- Imperial County (shares the 922 prefix with the Coachella Valley)
  ['El Centro', 0.0825, [[92243, 92244]], 'Imperial'],
  ['Calexico', 0.0825, [[92231, 92232]], 'Imperial'],
  ['Brawley', 0.0775, [[92227, 92227]], 'Imperial'],
  ['Imperial', 0.0775, [[92251, 92251]], 'Imperial'],
  ['Holtville', 0.0775, [[92250, 92250]], 'Imperial'],
  ['Westmorland', 0.0775, [[92281, 92281]], 'Imperial'],

  // --- Ventura County
  ['Oxnard', 0.0925, [[93030, 93036]]],
  ['Port Hueneme', 0.0875, [[93041, 93044]]],
  ['Ventura', 0.0775, [[93001, 93007]]],
  ['Santa Paula', 0.0825, [[93060, 93061]]],
  ['Camarillo', 0.0725, [[93010, 93012]]],
  ['Thousand Oaks', 0.0725, [[91358, 91362]], 'Ventura'],
  ['Simi Valley', 0.0725, [[93062, 93094]]],

  // --- Santa Barbara County
  ['Carpinteria', 0.09, [[93013, 93014]]],
  ['Santa Barbara', 0.0875, [[93101, 93111]]],
  ['Goleta', 0.0775, [[93116, 93118]]],
  // The footprint stops at the 931 prefix. North of it, 934 mixes Santa Barbara
  // County with San Luis Obispo — Central Coast, outside the service area.
];

const COUNTIES = [
  'Los Angeles', 'Orange', 'San Diego', 'Riverside',
  'San Bernardino', 'Imperial', 'Ventura', 'Santa Barbara',
];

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

function cityFor(zipNumber) {
  for (const [city, rate, ranges, county, downBias] of CITIES) {
    for (const [lo, hi] of ranges) {
      if (zipNumber >= lo && zipNumber <= hi) return { city, rate, county, downBias };
    }
  }
  return null;
}

/**
 * California registration is charged on value, not a flat fee: base title,
 * plate and CHP fees plus a vehicle licence fee of 0.65% of the selling price.
 */
export function registrationFee(sellingPrice) {
  return Math.round(CA.registrationBase + CA.vlfRate * sellingPrice);
}

/**
 * Resolve a 5-digit ZIP into everything the pricing engine needs.
 * Returns `null` for any ZIP outside the Southern California service area.
 */
export function lookupZip(zip) {
  const clean = String(zip ?? '').trim();
  if (!isValidZip(clean)) return null;

  const region = REGIONS[clean.slice(0, 3)];
  if (!region) return null;

  const [regionName, county, regionRate, demand, supply, transportFee, downBias] = region;
  const match = cityFor(Number(clean));
  const seed = hashString(`zip:${clean}`);

  // ZIPs inside one submarket still differ a little from each other — a dealer
  // three exits down the freeway prices differently than one on the boulevard.
  const jitter = ((seed % 1000) / 1000 - 0.5) * 0.02; // ±1%

  return {
    zip: clean,
    city: match?.city ?? regionName,
    county: match?.county ?? county,
    region: regionName,
    market: match ? `${match.city}, CA` : `${regionName}, CA`,
    stateCode: 'CA',
    stateName: 'California',
    isMetro: transportFee === 0,
    demand: Number((demand + jitter).toFixed(4)),
    supply,
    transportFee,
    downBias: match?.downBias ?? downBias,
    tax: { rate: match?.rate ?? regionRate, base: CA.baseTaxRate },
    docFee: CA.docFeeCap,
    evCredit: CA.evCredit,
    seed,
  };
}

/** Every district rate we quote, for the "cheapest place to sign" callouts. */
export function taxRateRange() {
  const rates = [
    ...CITIES.map(([, rate]) => rate),
    ...Object.values(REGIONS).map((r) => r[2]),
  ];
  return { min: Math.min(...rates), max: Math.max(...rates) };
}

export function taxNote(zip) {
  const districts = zip.tax.rate - CA.baseTaxRate;
  return districts > 0.0001
    ? `California ${(CA.baseTaxRate * 100).toFixed(2)}% plus ${(districts * 100).toFixed(2)}% in ${zip.city} district tax`
    : `California statewide ${(CA.baseTaxRate * 100).toFixed(2)}% — no district add-on in ${zip.city}`;
}

/** Sample ZIPs across the footprint, used for the "try one of these" chips. */
export const SAMPLE_ZIPS = ['90210', '90401', '92660', '92101', '91302', '92501'];

/** Submarkets used for the side-by-side "same car elsewhere in SoCal" table. */
export const COMPARISON_ZIPS = ['90401', '90210', '92660', '92101', '93012', '92501'];

export const SERVICE_AREA = {
  counties: COUNTIES,
  countyCount: COUNTIES.length,
  submarketCount: Object.keys(REGIONS).length,
  cityCount: CITIES.length,
};
