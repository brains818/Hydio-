// vehicles.js — the brokerage inventory catalog.
//
// Every vehicle carries the four numbers a lease is actually built from:
//   msrp        capitalized cost before any discount
//   discount    typical off-MSRP selling price in a neutral market
//   residual    base residual value at 36 months / 12k miles a year
//   mf          base money factor for a Tier 1 credit profile
// Everything else (term, mileage, ZIP, credit tier, the day's market index)
// adjusts those four in lib/pricing.js.

const V = (o) => ({
  seats: 5,
  drivetrain: 'FWD',
  acqFee: 695,
  dispFee: 395,
  leaseCash: 0,
  colors: [],
  features: [],
  ...o,
});

export const VEHICLES = [
  // ---------------------------------------------------------------- sedans
  V({
    id: 'toyota-camry-le', year: 2026, make: 'Toyota', model: 'Camry', trim: 'LE Hybrid',
    body: 'sedan', fuel: 'hybrid', segment: 'Midsize sedan',
    msrp: 30400, discount: 0.025, residual: 0.61, mf: 0.00125, leaseCash: 500,
    hp: 225, zeroToSixty: 7.4, econ: 51, econUnit: 'mpg combined', cargo: 15.1,
    drivetrain: 'FWD', accent: '#8f99a8', popularity: 96,
    colors: [['Wind Chill Pearl', '#eef0f2'], ['Celestial Silver', '#a8adb4'], ['Midnight Black', '#181a1d'], ['Reservoir Blue', '#33506e'], ['Supersonic Red', '#a51c22']],
    features: ['Toyota Safety Sense 3.0', '8-inch touchscreen', 'Wireless CarPlay & Android Auto', 'Dual-zone climate', 'Blind-spot monitor'],
  }),
  V({
    id: 'honda-accord-ex', year: 2026, make: 'Honda', model: 'Accord', trim: 'EX-L Hybrid',
    body: 'sedan', fuel: 'hybrid', segment: 'Midsize sedan',
    msrp: 34600, discount: 0.035, residual: 0.585, mf: 0.00155, leaseCash: 750,
    hp: 204, zeroToSixty: 6.8, econ: 48, econUnit: 'mpg combined', cargo: 16.7,
    accent: '#5c6b7a', popularity: 88,
    colors: [['Platinum White', '#f0f0ee'], ['Meteorite Gray', '#565a5f'], ['Canyon River Blue', '#3b5266'], ['Crystal Black', '#141414']],
    features: ['Honda Sensing', '12.3-inch display', 'Heated leather seats', 'Wireless charging', 'Bose 12-speaker audio'],
  }),
  V({
    id: 'honda-civic-sport', year: 2026, make: 'Honda', model: 'Civic', trim: 'Sport',
    body: 'sedan', fuel: 'gas', segment: 'Compact sedan',
    msrp: 27900, discount: 0.02, residual: 0.62, mf: 0.00145, leaseCash: 250,
    hp: 158, zeroToSixty: 8.2, econ: 35, econUnit: 'mpg combined', cargo: 14.8,
    accent: '#7b8794', popularity: 91,
    colors: [['Sonic Gray Pearl', '#6d7276'], ['Platinum White', '#f2f2f0'], ['Rallye Red', '#b3151d'], ['Crystal Black', '#131313']],
    features: ['Honda Sensing', '9-inch touchscreen', '18-inch alloy wheels', 'Remote start', 'Dual-zone climate'],
  }),
  V({
    id: 'toyota-corolla-le', year: 2026, make: 'Toyota', model: 'Corolla', trim: 'LE',
    body: 'sedan', fuel: 'gas', segment: 'Compact sedan',
    msrp: 24600, discount: 0.02, residual: 0.615, mf: 0.00115, leaseCash: 500,
    hp: 169, zeroToSixty: 8.6, econ: 35, econUnit: 'mpg combined', cargo: 13.1,
    accent: '#93999e', popularity: 84,
    colors: [['Ice Cap', '#eff2f3'], ['Celestite Gray', '#8a9096'], ['Underground', '#4a4a46'], ['Ruby Flare Pearl', '#8e1c22']],
    features: ['Toyota Safety Sense 3.0', 'Apple CarPlay', 'LED headlights', 'Automatic climate control', 'Lane tracing assist'],
  }),
  V({
    id: 'hyundai-elantra-sel', year: 2026, make: 'Hyundai', model: 'Elantra', trim: 'SEL Convenience',
    body: 'sedan', fuel: 'gas', segment: 'Compact sedan',
    msrp: 24400, discount: 0.055, residual: 0.545, mf: 0.00135, leaseCash: 1500,
    hp: 147, zeroToSixty: 8.8, econ: 36, econUnit: 'mpg combined', cargo: 14.2,
    accent: '#6f7f8c', popularity: 72,
    colors: [['Serenity White', '#f4f4f2'], ['Ecotronic Gray', '#71767a'], ['Ultimate Red', '#a4141c'], ['Amazon Gray', '#3f4b52']],
    features: ['Hyundai SmartSense', 'Digital key', '10.25-inch cluster', 'Heated front seats', "America's Best Warranty"],
  }),
  V({
    id: 'nissan-sentra-sv', year: 2026, make: 'Nissan', model: 'Sentra', trim: 'SV',
    body: 'sedan', fuel: 'gas', segment: 'Compact sedan',
    msrp: 23700, discount: 0.06, residual: 0.52, mf: 0.00140, leaseCash: 1750,
    hp: 149, zeroToSixty: 8.9, econ: 34, econUnit: 'mpg combined', cargo: 14.3,
    accent: '#7d848c', popularity: 63,
    colors: [['Aspen White', '#f3f3f1'], ['Gun Metallic', '#63686c'], ['Scarlet Ember', '#9c2019'], ['Deep Blue Pearl', '#2c3f5c']],
    features: ['Nissan Safety Shield 360', 'Zero Gravity seats', '8-inch touchscreen', 'Remote engine start', 'Intelligent cruise control'],
  }),
  V({
    id: 'bmw-330i-xdrive', year: 2026, make: 'BMW', model: '330i', trim: 'xDrive',
    body: 'sedan', fuel: 'gas', segment: 'Luxury sedan',
    msrp: 51900, discount: 0.06, residual: 0.575, mf: 0.00180, leaseCash: 1500,
    hp: 255, zeroToSixty: 5.5, econ: 29, econUnit: 'mpg combined', cargo: 17.0,
    drivetrain: 'AWD', acqFee: 925, accent: '#33506e', popularity: 79,
    colors: [['Alpine White', '#f5f5f3'], ['Black Sapphire', '#101318'], ['Portimao Blue', '#2b4a7a'], ['Skyscraper Gray', '#6b7076']],
    features: ['BMW Live Cockpit Plus', 'Adaptive M suspension', 'Heated sport seats', 'Harman Kardon audio', 'Driving Assistant'],
  }),

  // ------------------------------------------------------------- crossovers
  V({
    id: 'toyota-rav4-xle', year: 2026, make: 'Toyota', model: 'RAV4', trim: 'XLE Hybrid AWD',
    body: 'suv', fuel: 'hybrid', segment: 'Compact SUV',
    msrp: 35800, discount: 0.01, residual: 0.645, mf: 0.00130, leaseCash: 0,
    hp: 219, zeroToSixty: 7.4, econ: 39, econUnit: 'mpg combined', cargo: 37.5,
    drivetrain: 'AWD', accent: '#4b5c50', popularity: 99,
    colors: [['Blueprint', '#3d5570'], ['Silver Sky', '#adb2b7'], ['Midnight Black', '#161616'], ['Ruby Flare Pearl', '#8f1d22'], ['Cavalry Blue', '#5c7d99']],
    features: ['Toyota Safety Sense 3.0', 'Power liftgate', 'All-wheel drive', 'Heated front seats', 'Roof rails'],
  }),
  V({
    id: 'honda-crv-exl', year: 2026, make: 'Honda', model: 'CR-V', trim: 'EX-L AWD',
    body: 'suv', fuel: 'gas', segment: 'Compact SUV',
    msrp: 37900, discount: 0.02, residual: 0.615, mf: 0.00150, leaseCash: 500,
    hp: 190, zeroToSixty: 8.2, econ: 30, econUnit: 'mpg combined', cargo: 39.3,
    drivetrain: 'AWD', accent: '#5a6570', popularity: 94,
    colors: [['Urban Gray Pearl', '#767b80'], ['Platinum White', '#f1f1ef'], ['Canyon River Blue', '#3a5164'], ['Crystal Black', '#121212']],
    features: ['Honda Sensing', 'Leather-trimmed seats', 'Hands-free power tailgate', 'Wireless CarPlay', 'Heated front seats'],
  }),
  V({
    id: 'mazda-cx5-preferred', year: 2026, make: 'Mazda', model: 'CX-5', trim: 'Preferred AWD',
    body: 'suv', fuel: 'gas', segment: 'Compact SUV',
    msrp: 33100, discount: 0.045, residual: 0.575, mf: 0.00160, leaseCash: 1000,
    hp: 187, zeroToSixty: 8.5, econ: 27, econUnit: 'mpg combined', cargo: 30.8,
    drivetrain: 'AWD', accent: '#7a1d24', popularity: 76,
    colors: [['Soul Red Crystal', '#8f151c'], ['Machine Gray', '#54585c'], ['Snowflake White', '#f0f1f1'], ['Deep Crystal Blue', '#26364f']],
    features: ['i-Activsense safety', 'Leatherette seating', 'Bose 10-speaker audio', 'Power moonroof', 'i-Activ AWD'],
  }),
  V({
    id: 'hyundai-tucson-sel', year: 2026, make: 'Hyundai', model: 'Tucson', trim: 'SEL AWD',
    body: 'suv', fuel: 'gas', segment: 'Compact SUV',
    msrp: 32800, discount: 0.055, residual: 0.545, mf: 0.00145, leaseCash: 1750,
    hp: 187, zeroToSixty: 8.8, econ: 27, econUnit: 'mpg combined', cargo: 38.7,
    drivetrain: 'AWD', accent: '#4c5b66', popularity: 71,
    colors: [['Shimmering Silver', '#a9aeb2'], ['Serenity White', '#f3f3f1'], ['Deep Sea Blue', '#2d4358'], ['Titan Gray', '#5a5f63']],
    features: ['Hyundai SmartSense', '12.3-inch navigation', 'Hands-free liftgate', 'Heated seats & wheel', 'Digital key'],
  }),
  V({
    id: 'nissan-rogue-sv', year: 2026, make: 'Nissan', model: 'Rogue', trim: 'SV AWD',
    body: 'suv', fuel: 'gas', segment: 'Compact SUV',
    msrp: 33900, discount: 0.07, residual: 0.525, mf: 0.00150, leaseCash: 2250,
    hp: 201, zeroToSixty: 8.1, econ: 31, econUnit: 'mpg combined', cargo: 36.5,
    drivetrain: 'AWD', accent: '#63696f', popularity: 68,
    colors: [['Everest White', '#f2f2f0'], ['Boulder Gray', '#6a6f73'], ['Rosewood', '#5b2b2f'], ['Deep Ocean Blue', '#27384f']],
    features: ['ProPILOT Assist', 'Divide-N-Hide cargo system', 'Remote start', 'Heated front seats', 'Around View Monitor'],
  }),
  V({
    id: 'ford-bronco-sport', year: 2026, make: 'Ford', model: 'Bronco Sport', trim: 'Big Bend 4x4',
    body: 'suv', fuel: 'gas', segment: 'Compact SUV',
    msrp: 35200, discount: 0.06, residual: 0.575, mf: 0.00165, leaseCash: 1500,
    hp: 181, zeroToSixty: 8.4, econ: 26, econUnit: 'mpg combined', cargo: 32.5,
    drivetrain: '4x4', accent: '#3f5748', popularity: 74,
    colors: [['Eruption Green', '#3c5a46'], ['Cactus Gray', '#8b8b7d'], ['Oxford White', '#f2f2ef'], ['Azure Gray', '#5d6a72']],
    features: ['G.O.A.T. terrain modes', 'Ford Co-Pilot360', 'Trail-ready 4x4', 'Rubber floor liners', 'Roof rails with crossbars'],
  }),
  V({
    id: 'subaru-outback-premium', year: 2026, make: 'Subaru', model: 'Outback', trim: 'Premium AWD',
    body: 'wagon', fuel: 'gas', segment: 'Midsize wagon',
    msrp: 34500, discount: 0.03, residual: 0.60, mf: 0.00150, leaseCash: 500,
    hp: 182, zeroToSixty: 8.7, econ: 29, econUnit: 'mpg combined', cargo: 32.6,
    drivetrain: 'AWD', accent: '#3d5266', popularity: 77,
    colors: [['Autumn Green', '#40513f'], ['Crystal White Pearl', '#f2f2f0'], ['Abyss Blue', '#22344d'], ['Magnetite Gray', '#585d61']],
    features: ['EyeSight Driver Assist', 'Symmetrical AWD', 'X-MODE', '11.6-inch touchscreen', '8.7 inches of ground clearance'],
  }),
  V({
    id: 'mazda3-select', year: 2026, make: 'Mazda', model: 'Mazda3', trim: 'Select Hatchback',
    body: 'hatch', fuel: 'gas', segment: 'Compact hatchback',
    msrp: 27100, discount: 0.04, residual: 0.575, mf: 0.00165, leaseCash: 750,
    hp: 191, zeroToSixty: 7.8, econ: 30, econUnit: 'mpg combined', cargo: 20.1,
    accent: '#6b1f26', popularity: 66,
    colors: [['Soul Red Crystal', '#8d161d'], ['Polymetal Gray', '#6e7378'], ['Snowflake White', '#f0f1f1'], ['Jet Black', '#121214']],
    features: ['i-Activsense safety', '8.8-inch center display', 'Leatherette trim', 'Blind-spot monitoring', 'Adaptive front lighting'],
  }),

  // --------------------------------------------------------- three-row SUVs
  V({
    id: 'kia-telluride-ex', year: 2026, make: 'Kia', model: 'Telluride', trim: 'EX AWD',
    body: 'suv', fuel: 'gas', segment: '3-row SUV', seats: 8,
    msrp: 47200, discount: 0.02, residual: 0.605, mf: 0.00155, leaseCash: 500,
    hp: 291, zeroToSixty: 7.1, econ: 22, econUnit: 'mpg combined', cargo: 46.0,
    drivetrain: 'AWD', accent: '#3b4750', popularity: 90,
    colors: [['Ebony Black', '#141518'], ['Wolf Gray', '#5f656a'], ['Glacial White Pearl', '#f2f3f1'], ['Dark Moss', '#4a5142']],
    features: ['Kia Drive Wise', 'Second-row captain chairs', 'Dual sunroof', 'Highway Driving Assist', 'Harman Kardon audio'],
  }),
  V({
    id: 'toyota-highlander-xle', year: 2026, make: 'Toyota', model: 'Highlander', trim: 'XLE AWD',
    body: 'suv', fuel: 'gas', segment: '3-row SUV', seats: 8,
    msrp: 47800, discount: 0.02, residual: 0.615, mf: 0.00135, leaseCash: 500,
    hp: 265, zeroToSixty: 7.2, econ: 24, econUnit: 'mpg combined', cargo: 48.4,
    drivetrain: 'AWD', accent: '#4a5560', popularity: 85,
    colors: [['Celestial Silver', '#a9aeb3'], ['Blueprint', '#3c5470'], ['Midnight Black', '#161616'], ['Wind Chill Pearl', '#eef0f2']],
    features: ['Toyota Safety Sense 3.0', 'Power moonroof', 'Second-row captain chairs', 'Hands-free liftgate', 'Wireless charging'],
  }),
  V({
    id: 'jeep-grand-cherokee-ltd', year: 2026, make: 'Jeep', model: 'Grand Cherokee', trim: 'Limited 4x4',
    body: 'suv', fuel: 'gas', segment: 'Midsize SUV',
    msrp: 51600, discount: 0.105, residual: 0.505, mf: 0.00170, leaseCash: 3500,
    hp: 293, zeroToSixty: 7.0, econ: 21, econUnit: 'mpg combined', cargo: 37.7,
    drivetrain: '4x4', accent: '#3f4a3d', popularity: 70,
    colors: [['Baltic Gray', '#5c6165'], ['Bright White', '#f4f4f2'], ['Velvet Red', '#6b1a24'], ['Rocky Mountain Pearl', '#4d5a58']],
    features: ['Quadra-Trac 4x4', 'Uconnect 5 with 10.1-inch display', 'Ventilated leather seats', 'Adaptive cruise', 'Air suspension available'],
  }),
  V({
    id: 'bmw-x5-40i', year: 2026, make: 'BMW', model: 'X5', trim: 'xDrive40i',
    body: 'suv', fuel: 'gas', segment: 'Luxury SUV',
    msrp: 72400, discount: 0.055, residual: 0.575, mf: 0.00185, leaseCash: 2000,
    hp: 375, zeroToSixty: 5.3, econ: 25, econUnit: 'mpg combined', cargo: 33.9,
    drivetrain: 'AWD', acqFee: 925, accent: '#242a33', popularity: 81,
    colors: [['Carbon Black', '#1a1e26'], ['Mineral White', '#f0f0ee'], ['Phytonic Blue', '#27405e'], ['Brooklyn Gray', '#5b6167']],
    features: ['48-volt mild hybrid', 'Panoramic roof', 'Vernasca leather', 'Live Cockpit Professional', 'Adaptive suspension'],
  }),
  V({
    id: 'lexus-rx350-premium', year: 2026, make: 'Lexus', model: 'RX 350', trim: 'Premium AWD',
    body: 'suv', fuel: 'gas', segment: 'Luxury SUV',
    msrp: 55900, discount: 0.03, residual: 0.615, mf: 0.00145, leaseCash: 1000,
    hp: 275, zeroToSixty: 7.2, econ: 25, econUnit: 'mpg combined', cargo: 29.6,
    drivetrain: 'AWD', acqFee: 795, accent: '#4d5359', popularity: 83,
    colors: [['Eminent White Pearl', '#f2f2f0'], ['Nebula Gray Pearl', '#585e64'], ['Matador Red Mica', '#7d1520'], ['Cloudburst Gray', '#7b8288']],
    features: ['Lexus Safety System+ 3.0', '14-inch touchscreen', 'NuLuxe trimmed seats', 'Panoramic roof', 'Wireless charging'],
  }),
  V({
    id: 'mercedes-glc300', year: 2026, make: 'Mercedes-Benz', model: 'GLC 300', trim: '4MATIC',
    body: 'suv', fuel: 'gas', segment: 'Luxury SUV',
    msrp: 56200, discount: 0.05, residual: 0.575, mf: 0.00190, leaseCash: 1500,
    hp: 255, zeroToSixty: 6.2, econ: 25, econUnit: 'mpg combined', cargo: 31.3,
    drivetrain: 'AWD', acqFee: 1095, accent: '#2f353b', popularity: 78,
    colors: [['Polar White', '#f3f3f1'], ['Selenite Gray', '#5a6065'], ['Nautic Blue', '#26405c'], ['Obsidian Black', '#131315']],
    features: ['MBUX with 11.9-inch display', 'Burmester 3D audio', 'Panoramic sunroof', '64-color ambient lighting', 'Driver Assistance Package'],
  }),
  V({
    id: 'audi-q5-45', year: 2026, make: 'Audi', model: 'Q5', trim: '45 Premium Plus quattro',
    body: 'suv', fuel: 'gas', segment: 'Luxury SUV',
    msrp: 54600, discount: 0.065, residual: 0.55, mf: 0.00175, leaseCash: 2500,
    hp: 261, zeroToSixty: 5.8, econ: 25, econUnit: 'mpg combined', cargo: 25.8,
    drivetrain: 'AWD', acqFee: 995, accent: '#333a40', popularity: 75,
    colors: [['Glacier White', '#f2f3f2'], ['Manhattan Gray', '#5c6165'], ['Navarra Blue', '#1f3a5e'], ['Mythos Black', '#131416']],
    features: ['quattro all-wheel drive', 'Virtual Cockpit Plus', 'Bang & Olufsen audio', 'Panoramic sunroof', 'Adaptive cruise assist'],
  }),

  // --------------------------------------------------------------- pickups
  V({
    id: 'ford-f150-xlt', year: 2026, make: 'Ford', model: 'F-150', trim: 'XLT SuperCrew 4x4',
    body: 'truck', fuel: 'gas', segment: 'Full-size pickup', seats: 6,
    msrp: 57300, discount: 0.095, residual: 0.585, mf: 0.00165, leaseCash: 3000,
    hp: 325, zeroToSixty: 6.3, econ: 20, econUnit: 'mpg combined', cargo: 52.8,
    drivetrain: '4x4', accent: '#2c3d52', popularity: 93,
    colors: [['Antimatter Blue', '#28405c'], ['Oxford White', '#f3f3f0'], ['Carbonized Gray', '#54585c'], ['Rapid Red', '#8c1620'], ['Agate Black', '#131315']],
    features: ['Pro Power Onboard', 'Ford Co-Pilot360', 'Trailer tow package', '12-inch touchscreen', 'Tailgate work surface'],
  }),
  V({
    id: 'chevy-silverado-lt', year: 2026, make: 'Chevrolet', model: 'Silverado 1500', trim: 'LT Crew Cab 4WD',
    body: 'truck', fuel: 'gas', segment: 'Full-size pickup', seats: 6,
    msrp: 55900, discount: 0.11, residual: 0.555, mf: 0.00170, leaseCash: 3750,
    hp: 355, zeroToSixty: 6.1, econ: 19, econUnit: 'mpg combined', cargo: 53.0,
    drivetrain: '4WD', accent: '#3a4249', popularity: 86,
    colors: [['Summit White', '#f4f4f2'], ['Sterling Gray', '#5f646a'], ['Radiant Red', '#8a1720'], ['Lakeshore Blue', '#2b4763']],
    features: ['13.4-inch infotainment', 'Chevy Safety Assist', 'Multi-Flex tailgate', 'Trailering package', 'Wireless CarPlay'],
  }),
  V({
    id: 'ram-1500-bighorn', year: 2026, make: 'Ram', model: '1500', trim: 'Big Horn Crew Cab 4x4',
    body: 'truck', fuel: 'gas', segment: 'Full-size pickup', seats: 6,
    msrp: 54800, discount: 0.13, residual: 0.515, mf: 0.00175, leaseCash: 4500,
    hp: 420, zeroToSixty: 5.9, econ: 19, econUnit: 'mpg combined', cargo: 53.9,
    drivetrain: '4x4', accent: '#4a3f38', popularity: 74,
    colors: [['Diamond Black', '#141416'], ['Billet Silver', '#9ba0a5'], ['Delmonico Red', '#6f151c'], ['Patriot Blue', '#22375a']],
    features: ['Hurricane inline-six', 'Uconnect 5 12-inch display', 'RamBox cargo management', 'Class-exclusive coil suspension', 'Trailer brake controller'],
  }),
  V({
    id: 'toyota-tacoma-trd', year: 2026, make: 'Toyota', model: 'Tacoma', trim: 'TRD Sport 4x4',
    body: 'truck', fuel: 'gas', segment: 'Midsize pickup', seats: 5,
    msrp: 46400, discount: 0.01, residual: 0.665, mf: 0.00140, leaseCash: 0,
    hp: 278, zeroToSixty: 6.7, econ: 21, econUnit: 'mpg combined', cargo: 40.0,
    drivetrain: '4x4', accent: '#4a5344', popularity: 89,
    colors: [['Underground', '#4b4b47'], ['Ice Cap', '#eff2f3'], ['Bronze Oxide', '#7a5230'], ['Blue Crush Mica', '#2b5a7d']],
    features: ['i-FORCE turbo four', 'Multi-terrain select', 'TRD-tuned suspension', '14-inch touchscreen', 'Composite bed with power outlet'],
  }),

  // ------------------------------------------------------------------- EVs
  V({
    id: 'tesla-model3-lr', year: 2026, make: 'Tesla', model: 'Model 3', trim: 'Long Range AWD',
    body: 'sedan', fuel: 'ev', segment: 'Electric sedan',
    msrp: 45490, discount: 0.0, residual: 0.505, mf: 0.00215, leaseCash: 2500,
    hp: 394, zeroToSixty: 4.2, econ: 341, econUnit: 'miles of range', cargo: 24.0,
    drivetrain: 'AWD', acqFee: 795, accent: '#1d2126', popularity: 92,
    colors: [['Stealth Gray', '#4e5257'], ['Pearl White', '#f2f2f0'], ['Deep Blue Metallic', '#22375c'], ['Ultra Red', '#8f1219']],
    features: ['Supercharger network access', '15-inch center display', 'Autopilot included', 'Glass roof', 'Over-the-air updates'],
  }),
  V({
    id: 'tesla-modely-lr', year: 2026, make: 'Tesla', model: 'Model Y', trim: 'Long Range AWD',
    body: 'suv', fuel: 'ev', segment: 'Electric SUV',
    msrp: 49490, discount: 0.0, residual: 0.515, mf: 0.00210, leaseCash: 3000,
    hp: 384, zeroToSixty: 4.6, econ: 320, econUnit: 'miles of range', cargo: 76.2,
    drivetrain: 'AWD', acqFee: 795, accent: '#20242a', popularity: 97,
    colors: [['Stealth Gray', '#4e5257'], ['Pearl White', '#f2f2f0'], ['Quicksilver', '#9aa0a6'], ['Ultra Red', '#8f1219']],
    features: ['Supercharger network access', 'Heat pump climate system', 'Autopilot included', 'Power liftgate', 'Panoramic glass roof'],
  }),
  V({
    id: 'hyundai-ioniq5-sel', year: 2026, make: 'Hyundai', model: 'IONIQ 5', trim: 'SEL AWD',
    body: 'suv', fuel: 'ev', segment: 'Electric SUV',
    msrp: 51900, discount: 0.075, residual: 0.475, mf: 0.00105, leaseCash: 7500,
    hp: 320, zeroToSixty: 4.9, econ: 290, econUnit: 'miles of range', cargo: 59.3,
    drivetrain: 'AWD', accent: '#5c6b76', popularity: 80,
    colors: [['Cyber Gray', '#6e747a'], ['Atlas White', '#f3f3f1'], ['Digital Teal', '#2f5c5c'], ['Lucid Blue', '#3f6d8f']],
    features: ['800-volt fast charging', 'Vehicle-to-load power', 'Highway Driving Assist 2', 'Dual 12.3-inch displays', 'Complimentary charging credit'],
  }),
  V({
    id: 'ford-mache-premium', year: 2026, make: 'Ford', model: 'Mustang Mach-E', trim: 'Premium AWD',
    body: 'suv', fuel: 'ev', segment: 'Electric SUV',
    msrp: 50100, discount: 0.085, residual: 0.455, mf: 0.00095, leaseCash: 7500,
    hp: 346, zeroToSixty: 4.8, econ: 280, econUnit: 'miles of range', cargo: 59.7,
    drivetrain: 'AWD', accent: '#2b3a52', popularity: 73,
    colors: [['Grabber Blue', '#2a5c93'], ['Star White', '#f2f2ef'], ['Rapid Red', '#8b1520'], ['Shadow Black', '#131315']],
    features: ['BlueCruise hands-free driving', '15.5-inch touchscreen', 'B&O sound system', 'Panoramic fixed glass roof', 'Ford Power Promise home charger'],
  }),
  V({
    id: 'chevy-equinox-ev-lt', year: 2026, make: 'Chevrolet', model: 'Equinox EV', trim: 'LT FWD',
    body: 'suv', fuel: 'ev', segment: 'Electric SUV',
    msrp: 36700, discount: 0.045, residual: 0.475, mf: 0.00090, leaseCash: 7500,
    hp: 213, zeroToSixty: 8.0, econ: 319, econUnit: 'miles of range', cargo: 57.2,
    accent: '#3e4a55', popularity: 82,
    colors: [['Riptide Blue', '#28536b'], ['Summit White', '#f4f4f2'], ['Sterling Gray', '#5f646a'], ['Cacti Green', '#4f6046']],
    features: ['17.7-inch display', 'Super Cruise available', 'Regen on demand paddle', 'Chevy Safety Assist', 'Home charger credit'],
  }),
  V({
    id: 'porsche-macan-4', year: 2026, make: 'Porsche', model: 'Macan', trim: '4 Electric',
    body: 'suv', fuel: 'ev', segment: 'Luxury electric SUV',
    msrp: 81200, discount: 0.03, residual: 0.545, mf: 0.00195, leaseCash: 4000,
    hp: 402, zeroToSixty: 4.9, econ: 308, econUnit: 'miles of range', cargo: 54.0,
    drivetrain: 'AWD', acqFee: 1295, accent: '#1f242b', popularity: 69,
    colors: [['Ice Grey Metallic', '#a6acb2'], ['Carrara White', '#f2f3f2'], ['Gentian Blue', '#1f3a63'], ['Volcano Grey', '#4b4f53']],
    features: ['800-volt architecture', 'Porsche Active Suspension', 'Adaptive air suspension', 'Bose surround sound', 'Augmented-reality head-up display'],
  }),

  // ---------------------------------------------------------- vans & sport
  V({
    id: 'chrysler-pacifica-touring', year: 2026, make: 'Chrysler', model: 'Pacifica', trim: 'Touring L',
    body: 'van', fuel: 'gas', segment: 'Minivan', seats: 7,
    msrp: 47100, discount: 0.09, residual: 0.505, mf: 0.00170, leaseCash: 3250,
    hp: 287, zeroToSixty: 7.8, econ: 22, econUnit: 'mpg combined', cargo: 87.5,
    accent: '#404b57', popularity: 64,
    colors: [['Bright White', '#f4f4f2'], ['Ceramic Gray', '#63686d'], ['Fathom Blue', '#233a58'], ['Velvet Red', '#6c1b25']],
    features: ['Stow ’n Go seating', 'Uconnect 5 with 10.1-inch display', 'Tri-pane panoramic sunroof', 'FamCAM interior camera', 'Hands-free sliding doors'],
  }),
  V({
    id: 'toyota-sienna-xle', year: 2026, make: 'Toyota', model: 'Sienna', trim: 'XLE Hybrid AWD',
    body: 'van', fuel: 'hybrid', segment: 'Minivan', seats: 7,
    msrp: 48200, discount: 0.01, residual: 0.625, mf: 0.00135, leaseCash: 0,
    hp: 245, zeroToSixty: 7.7, econ: 35, econUnit: 'mpg combined', cargo: 75.2,
    drivetrain: 'AWD', accent: '#4a5259', popularity: 79,
    colors: [['Celestial Silver', '#a9aeb3'], ['Predawn Gray Mica', '#5d6266'], ['Blueprint', '#3c5470'], ['Midnight Black', '#161616']],
    features: ['Hybrid AWD standard', 'Toyota Safety Sense 3.0', 'Power sliding doors', 'Built-in vacuum available', '1500-watt inverter available'],
  }),
  V({
    id: 'ford-mustang-gt', year: 2026, make: 'Ford', model: 'Mustang', trim: 'GT Premium Fastback',
    body: 'coupe', fuel: 'gas', segment: 'Sports coupe', seats: 4,
    msrp: 52300, discount: 0.055, residual: 0.575, mf: 0.00185, leaseCash: 1500,
    hp: 480, zeroToSixty: 4.2, econ: 18, econUnit: 'mpg combined', cargo: 13.3,
    drivetrain: 'RWD', accent: '#8a1620', popularity: 71,
    colors: [['Race Red', '#96131c'], ['Oxford White', '#f3f3f0'], ['Dark Matter Gray', '#4c5054'], ['Blue Ember', '#1f3f6e']],
    features: ['5.0L Coyote V8', 'Active valve exhaust', 'Digital instrument cluster', 'MagneRide damping available', 'Recaro seats available'],
  }),
  V({
    id: 'mini-cooper-s-conv', year: 2026, make: 'MINI', model: 'Cooper S', trim: 'Convertible',
    body: 'convertible', fuel: 'gas', segment: 'Convertible', seats: 4,
    msrp: 40300, discount: 0.05, residual: 0.545, mf: 0.00190, leaseCash: 2000,
    hp: 201, zeroToSixty: 6.7, econ: 30, econUnit: 'mpg combined', cargo: 5.7,
    acqFee: 925, accent: '#1f4d6e', popularity: 58,
    colors: [['Blazing Blue', '#1f4f78'], ['Nanuq White', '#f2f3f2'], ['Midnight Black', '#131315'], ['Sunny Side Yellow', '#c8971e']],
    features: ['Fully automatic soft top', 'Round OLED display', 'John Cooper Works trim available', 'Always-open timer', 'Harman Kardon audio'],
  }),
];

export const MAKES = [...new Set(VEHICLES.map((v) => v.make))].sort();
export const BODIES = [
  { id: 'sedan', label: 'Sedan' },
  { id: 'suv', label: 'SUV' },
  { id: 'truck', label: 'Truck' },
  { id: 'hatch', label: 'Hatchback' },
  { id: 'wagon', label: 'Wagon' },
  { id: 'van', label: 'Minivan' },
  { id: 'coupe', label: 'Coupe' },
  { id: 'convertible', label: 'Convertible' },
];
export const FUELS = [
  { id: 'gas', label: 'Gasoline' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'ev', label: 'Electric' },
];

export function vehicleById(id) {
  return VEHICLES.find((v) => v.id === id) ?? null;
}

export function vehicleName(v) {
  return `${v.year} ${v.make} ${v.model}`;
}
