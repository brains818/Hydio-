// art.js — inline SVG vehicle illustrations.
//
// The app ships no external images: every listing is drawn as a side-profile
// silhouette in the paint colour the shopper picked. Keeps the whole thing
// offline-capable and makes colour selection feel real.

const GROUND = 152;

const SHAPES = {
  sedan: {
    body: 'M22,132 C22,114 28,106 46,102 L108,92 L150,58 C158,50 168,47 180,47 L238,47 C252,47 262,51 270,59 L302,92 L354,102 C372,106 380,114 380,132 Z',
    glass: [
      'M118,90 L154,62 C159,57 165,55 172,55 L194,55 L194,90 Z',
      'M204,55 L236,55 C245,55 251,57 257,63 L282,90 L204,90 Z',
    ],
    wheels: [98, 306],
  },
  coupe: {
    body: 'M24,132 C24,116 30,108 48,104 L102,94 L146,58 C156,49 168,45 182,45 L226,45 C244,45 256,52 266,64 L318,100 L356,106 C372,109 380,117 380,132 Z',
    glass: [
      'M112,92 L150,60 C155,55 162,53 170,53 L196,53 L196,92 Z',
      'M206,53 L224,53 C236,53 245,58 252,66 L276,92 L206,92 Z',
    ],
    wheels: [98, 304],
  },
  hatch: {
    body: 'M22,132 C22,114 28,106 46,102 L102,92 L142,56 C150,48 160,45 172,45 L268,45 C282,45 292,50 300,60 L330,96 L354,102 C372,106 380,114 380,132 Z',
    glass: [
      'M112,90 L146,58 C151,53 157,51 164,51 L190,51 L190,90 Z',
      'M200,51 L264,51 C274,51 281,54 287,62 L308,90 L200,90 Z',
    ],
    wheels: [98, 308],
  },
  wagon: {
    body: 'M22,132 C22,114 28,106 46,102 L100,92 L140,56 C148,48 158,45 170,45 L300,45 C314,45 324,50 330,60 L350,94 L362,100 C376,104 380,114 380,132 Z',
    glass: [
      'M110,90 L144,58 C149,53 155,51 162,51 L188,51 L188,90 Z',
      'M198,51 L296,51 C306,51 313,54 318,62 L336,90 L198,90 Z',
    ],
    wheels: [96, 310],
  },
  // Boxier and taller than the wagon, with short overhangs and a near-vertical
  // tailgate — the profile that reads unmistakably as a crossover.
  suv: {
    body: 'M22,130 C22,112 26,103 42,99 L74,93 L100,46 C106,38 116,34 128,34 L296,34 C310,34 320,39 326,50 L346,92 L362,98 C376,102 380,112 380,130 Z',
    glass: [
      'M84,90 L106,48 C110,42 116,40 124,40 L186,40 L186,90 Z',
      'M196,40 L292,40 C301,40 307,43 311,50 L328,90 L196,90 Z',
    ],
    wheels: [100, 305],
  },
  truck: {
    body: 'M20,130 C20,112 24,103 40,99 L76,93 L104,46 C110,38 120,34 132,34 L216,34 C226,34 232,39 234,50 L238,92 L380,92 L380,130 Z',
    glass: [
      'M86,90 L110,48 C114,42 120,40 128,40 L172,40 L172,90 Z',
      'M182,40 L212,40 C220,40 224,43 225,50 L228,90 L182,90 Z',
    ],
    wheels: [98, 318],
  },
  van: {
    body: 'M20,130 C20,110 24,100 38,96 L64,60 C72,46 84,40 102,40 L300,40 C320,40 334,46 344,58 L366,92 C378,96 384,108 384,130 Z',
    glass: [
      'M54,90 L76,58 C81,50 88,47 98,47 L140,47 L140,90 Z',
      'M150,47 L232,47 L232,90 L150,90 Z',
      'M242,47 L296,47 C308,47 316,51 322,60 L338,90 L242,90 Z',
    ],
    wheels: [92, 316],
  },
  // Top down: the body stops at the beltline, a raked windshield stands alone
  // ahead of the cockpit, and the rear deck swells into a tonneau.
  convertible: {
    body: 'M22,132 C22,116 28,107 46,103 L104,94 L150,89 L250,89 C264,89 276,79 292,79 C308,79 318,88 324,96 L356,104 C374,108 380,116 380,132 Z',
    glass: ['M146,89 L158,57 L170,57 L164,89 Z'],
    cabin: 'M170,89 L250,89 L250,97 L170,97 Z',
    wheels: [100, 306],
  },
};

/** Pick a legible outline tone for very light or very dark paint. */
function shade(hex, amount) {
  const n = parseInt(hex.replace('#', ''), 16);
  const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
  const r = clamp(((n >> 16) & 255) * amount);
  const g = clamp(((n >> 8) & 255) * amount);
  const b = clamp((n & 255) * amount);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Render a vehicle as an inline SVG string.
 * @param {object} vehicle catalog entry
 * @param {string} paint   hex colour of the selected exterior
 * @param {object} [opts]  { className, ariaLabel }
 */
export function vehicleArt(vehicle, paint = '#5a6570', opts = {}) {
  const shape = SHAPES[vehicle.body] ?? SHAPES.sedan;
  const id = `g-${vehicle.id}-${paint.replace('#', '')}`;
  const top = shade(paint, 1.18);
  const bottom = shade(paint, 0.72);
  const edge = shade(paint, 0.55);

  const wheels = shape.wheels
    .map(
      (x) => `
      <circle cx="${x}" cy="128" r="25" fill="#15171b" />
      <circle cx="${x}" cy="128" r="14" fill="#b9bfc6" />
      <circle cx="${x}" cy="128" r="5.5" fill="#6f767e" />`,
    )
    .join('');

  const glass = shape.glass
    .map((d) => `<path d="${d}" fill="url(#${id}-glass)" />`)
    .join('');

  return `
<svg viewBox="0 0 400 175" class="${opts.className ?? 'vehicle-art'}" role="img"
     aria-label="${opts.ariaLabel ?? `${vehicle.year} ${vehicle.make} ${vehicle.model} illustration`}"
     xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <defs>
    <linearGradient id="${id}-paint" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${top}" />
      <stop offset="55%" stop-color="${paint}" />
      <stop offset="100%" stop-color="${bottom}" />
    </linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="#cdd8e4" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#7d8b9c" stop-opacity="0.9" />
    </linearGradient>
    <radialGradient id="${id}-shadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#000" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#000" stop-opacity="0" />
    </radialGradient>
  </defs>
  <ellipse cx="200" cy="${GROUND + 4}" rx="180" ry="12" fill="url(#${id}-shadow)" />
  <path d="${shape.body}" fill="url(#${id}-paint)" stroke="${edge}" stroke-width="1.5" stroke-linejoin="round" />
  ${shape.cabin ? `<path d="${shape.cabin}" fill="#20242a" opacity="0.85" />` : ''}
  ${glass}
  <path d="M196,92 L196,128" stroke="${edge}" stroke-width="1.4" opacity="0.5" fill="none" />
  <rect x="204" y="100" width="18" height="4" rx="2" fill="${edge}" opacity="0.75" />
  <path d="M18,112 L34,109 L34,120 L19,121 Z" fill="#ffeab0" opacity="0.95" />
  <path d="M382,110 L366,108 L366,119 L381,120 Z" fill="#e05b52" opacity="0.95" />
  ${wheels}
</svg>`.trim();
}

/** Small badge-sized mark used in compare chips and the saved-vehicles rail. */
export function vehicleGlyph(vehicle, paint = '#5a6570') {
  const shape = SHAPES[vehicle.body] ?? SHAPES.sedan;
  return `
<svg viewBox="0 0 400 175" class="vehicle-glyph" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <path d="${shape.body}" fill="${paint}" />
  ${shape.wheels.map((x) => `<circle cx="${x}" cy="128" r="22" fill="#15171b" />`).join('')}
</svg>`.trim();
}
