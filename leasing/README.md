# BrokerLease — shop vehicle leases by the day

A vehicle-leasing storefront where every listing is priced as an **all-in daily
rate for the shopper's ZIP code**, and the whole rate board **refreshes every
day**.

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
| Tax / fee / market data | `js/data/geo.js` |

Nothing else hard-codes the brand.

## What it does

**ZIP-based pricing.** A ZIP resolves to a state and a metro market, which
determines four things that genuinely move a lease payment:

- **How the state taxes a lease.** Most tax each monthly payment; New York, New
  Jersey, Ohio, Iowa and Minnesota tax the sum of all payments at signing; Texas,
  Georgia, Maryland and Delaware tax the full vehicle price up front; five states
  don't tax leases at all.
- **The blended tax rate**, from 0% to over 10%.
- **Documentation, title and registration fees**, which range from $85 to $899
  for the doc fee alone.
- **Dealer supply and delivery** — hot metros discount less off MSRP but hold
  more inventory; outlying markets discount harder and add a transport charge.

Electric vehicles also pick up state EV credits where they exist.

**Daily rates.** The headline number is total cost ÷ days held:

```
daily rate = (due at signing + remaining payments + disposition fee)
             ÷ (term × 30.4375)
```

Unlike a monthly payment, it cannot be improved by moving money to the signing
table or stretching the term — which is the whole argument for leading with it.

**A board that moves.** `lib/rates.js` derives a deterministic market index from
the calendar date: a national money-factor shift, an incentive multiplier, a
discount delta, plus per-vehicle daily lease cash. Everyone shopping the same ZIP
on the same day sees identical numbers; tomorrow's board differs. It rolls over
at local midnight, and the ticker counts down to it.

**The rest.** Faceted browse with live facet counts, a lease configurator (term,
annual mileage, cash down, credit tier, paint colour), full payment ledger,
side-by-side compare, a saved-vehicle garage, a downloadable rate sheet (CSV),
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
credit tier, term, region and the day's board. Money factor × 2400 = APR.

## Layout

```
leasing/
├── index.html              app shell: header, ticker, ZIP dialog, footer
├── assets/app.css          design tokens + components (light and dark)
└── js/
    ├── app.js              bootstrap, routes, render loop, delegated actions
    ├── data/
    │   ├── geo.js          ZIP → state/metro, tax rules, fees, EV credits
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

Money factors, residuals, incentives, tax rates and fees are realistic estimates
modelled from published industry norms — not live lender programs. Inventory
counts and delivery estimates are generated deterministically from the ZIP and
the date. Nothing here is an offer of credit, no data leaves the browser, and
submitting a reservation writes to `localStorage` and nowhere else.
