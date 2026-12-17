# BrokerLease — Southern California lease broker

A vehicle-leasing storefront for **Southern California only**. Every listing
carries both halves of a real offer: the **monthly payment**, and the **cash the
delivering dealer is actually advertising** to get it. The whole rate board
**refreshes every day**.

Service area: Los Angeles, Orange, San Diego, Riverside, San Bernardino,
Imperial, Ventura and Santa Barbara counties — 30 submarkets and 108 cities.
ZIPs outside the footprint are declined, not quoted.

No build step, no dependencies, no network calls. Plain ES modules.

## Run it

Browsers block ES module imports over `file://`, so serve the folder:

```bash
# from the repository root
python3 -m http.server 8000
```

Then open <http://localhost:8000/leasing/>.

Any static server works (`npx serve`, VS Code Live Server, etc.).

## About the source site

This was requested as a rebuild of <https://www.mybrokersms.com>. That domain is
blocked by this environment's network egress proxy and it is not indexed by the
search tools available here, so **none of its copy, branding, page structure or
inventory could be read**. The app was therefore built to the functional brief —
*"shop leasing vehicles based on the daily rates based on the ZIP code they are
searching from"* — under a neutral placeholder brand, **BrokerLease**.

Re-skinning to the real brand is deliberately contained:

| What | Where |
| --- | --- |
| Name, tagline, logo mark | `index.html` (header, footer, `<title>`) |
| Colours, type, radii, shadows | the token block at the top of `assets/app.css` |
| Marketing copy | `js/views/home.js`, `js/views/how-it-works.js` |
| Inventory | `js/data/vehicles.js` |
| Service area, district tax, fees | `js/data/geo.js` |

Nothing else hard-codes the brand.

## What it does

**ZIP-based pricing.** Every shopper is in California, so the *method* of taxing
a lease is constant: the state taxes each monthly payment, and taxes any
capitalized cost reduction at signing. What varies, ZIP by ZIP, is:

- **District sales tax.** A 7.25% statewide base plus local district add-ons,
  producing a real spread of **7.25% to 10.50%** across the footprint. Thousand
  Oaks and Camarillo sit at the floor; most of LA County is at 9.50%; Santa
  Monica, Long Beach, Pasadena, Glendale and Burbank hit 10.25%; Santa Fe
  Springs tops out at 10.50%. `geo.js` resolves 108 cities by ZIP range, falling
  back to the submarket rate.
- **Registration charged on value.** California's vehicle licence fee is 0.65%
  of the selling price on top of title, plate and CHP fees, so registration
  scales with the car rather than sitting flat.
- **Dealer supply and competition.** LA, Orange County and San Diego hold deep
  inventory and discount less off MSRP; the Coachella Valley and High Desert
  discount harder with fewer cars on the ground.
- **Delivery.** Included across the coastal metros; past the passes (Palm
  Springs, Victorville, El Centro, Santa Barbara) a transport charge and a
  longer ETA apply.

The dealer documentation fee is the one thing that doesn't move: California caps
it at $85 statewide. Electric vehicles pick up a California clean-vehicle credit.

**Down payments from the area and the dealer.** A payment on its own is easy to
flatter — move cash to the signing table and it drops. So the cash half of the
offer is not a slider default: `data/dealers.js` resolves each quote to a real
delivering store and the deal it is running today.

- **The area sets the posture.** Each ZIP carries a `downBias`. Beverly Hills
  (1.40), Santa Monica (1.30) and Newport Beach (1.25) advertise a large
  drive-off and a low payment; Victorville, South Gate, Compton (0.70) and
  Riverside (0.80) lead with sign-and-drive. Where a 3-digit prefix mixes very
  different neighbourhoods — 902xx runs from Beverly Hills to South Gate — the
  city overrides the submarket.
- **The store sets the deal.** Each dealer runs one of three offers per model,
  refreshed with the lender board: an *advertised special* (a snapped,
  marketing-shaped drive-off), a *$0-down sign-and-drive*, or a *markdown event*
  that puts extra money on the hood instead of the drive-off. Sign-and-drive is
  roughly 50% likely inland and 18% on the coast. Specials expire at month end.
- **Dealers are named and placed.** Quotes resolve to a store on a real SoCal
  auto row — Cerritos Auto Square, the Mile of Cars in National City, Kearny
  Mesa, Tustin — with a distance from the shopper's ZIP.

The shopper can override with **$0 down** or a **custom** figure; total cost of
the lease is printed alongside so the trade-off is visible.

**A board that moves.** `lib/rates.js` derives a deterministic market index from
the calendar date: a regional money-factor shift, an incentive multiplier, a
discount delta, plus per-vehicle daily lease cash. Everyone shopping the same ZIP
on the same day sees identical numbers; tomorrow's board differs. It rolls over
at local midnight, and the ticker counts down to it.

**The rest.** Faceted browse with live facet counts and ceilings on monthly
payment and due-at-signing, a lease configurator (term, annual mileage, cash
source, credit tier, paint colour), full payment ledger, side-by-side compare
across SoCal submarkets, a saved-vehicle garage, a copyable rate sheet (CSV),
and a four-step reservation flow. Everything persists to `localStorage`.

## Lease math

Standard captive-lender structure, implemented in `lib/pricing.js`:

```
adjusted cap cost = selling price + acquisition fee − down payment − incentives
depreciation/mo   = (adjusted cap cost − residual value) ÷ term
rent charge/mo    = (adjusted cap cost + residual value) × money factor
base payment      = depreciation + rent charge
```

Residual percentages adjust for term and annual mileage; money factors adjust for
credit tier, term, region and the day's board. Money factor × 2400 = APR. The
cap cost reduction comes from the delivering dealer's advertised offer unless the
shopper overrides it.

## Layout

```
leasing/
├── index.html              app shell: header, ticker, ZIP dialog, footer
├── assets/app.css          design tokens + components (light and dark)
└── js/
    ├── app.js              bootstrap, routes, render loop, delegated actions
    ├── data/
    │   ├── geo.js          SoCal ZIP → city/county/submarket, district tax, fees
    │   ├── dealers.js      partner dealer network and the offers it advertises
    │   └── vehicles.js     36-vehicle catalog
    ├── lib/
    │   ├── pricing.js      lease math
    │   ├── rates.js        daily market board, inventory, countdown
    │   ├── art.js          inline SVG vehicle silhouettes
    │   ├── store.js        shopper state + localStorage
    │   ├── router.js       hash router
    │   └── format.js       currency/date/escaping helpers
    ├── ui/components.js    shared markup builders
    └── views/              home, browse, vehicle, compare, garage,
                            rates, reserve, how-it-works
```

## The numbers are illustrative

Money factors, residuals, incentives, district tax rates and DMV fees are
realistic estimates modelled from published schedules and industry norms — not
live lender programs, and not tax advice. Inventory
counts and delivery estimates are generated deterministically from the ZIP and
the date. Nothing here is an offer of credit, no data leaves the browser, and
submitting a reservation writes to `localStorage` and nowhere else.

## Building a single-file copy

The app runs as-is from `leasing/index.html` over any static server. For hosts
that serve exactly one file, `build-single-file.mjs` inlines the stylesheet and
folds all 19 ES modules into one script:

```bash
node leasing/build-single-file.mjs dist/brokerlease.html
```

Each module is wrapped in its own function scope and returned as an exports
object, so nothing is renamed and two modules may export the same name — every
view exports `render`, for instance.
