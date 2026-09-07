# Hydio

This repository holds two independent, buildless web apps:

- **`leasing/`** — [BrokerLease](leasing/README.md), a Southern California
  vehicle-leasing storefront that prices every listing as an all-in daily rate
  for the shopper's ZIP code — district sales tax, dealer supply and delivery
  included — on a rate board that refreshes daily. Serve the repo root and open
  `/leasing/`.
- **the root files** — the Armenian radio player documented below.

---

# Hydio - Armenian Radio

A simple, no-build-step web app that plays radio stations from an editable
M3U playlist (`playlist.m3u`).

## Run it

Browsers block `fetch()` on files opened directly via `file://`, so serve
the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.

(Any static server works: `npx serve`, VS Code's Live Server extension, etc.)

## About the channel list

This app was meant to be seeded from https://arm-radio.com/'s M3U playlist,
but the environment this was built in has no general internet access (only
package registries), so the actual site couldn't be scraped or its stream
URLs verified.

`playlist.m3u` currently ships with:
- **One working test stream** (SomaFM Groove Salad, not Armenian) so you can
  confirm the player itself works.
- **Placeholder rows** for well-known Armenian stations (Public Radio of
  Armenia, Radio Van, Radio Hay, NOR FM Armenia, Русское Радио Армения,
  Jan FM, Ardzagank Radio) with `REPLACE_WITH_STREAM_URL` where a real
  stream URL goes. The app greys these out and shows a warning icon until
  you fill them in.

## Adding real stations from arm-radio.com

1. Open https://arm-radio.com/ in a normal browser and click "Play" on a
   station.
2. Open DevTools (F12) → **Network** tab → filter by "Media" (or search for
   `.mp3`, `.aac`, or `.m3u8`).
3. Find the actual stream request and copy its URL.
4. In `playlist.m3u`, replace the matching `REPLACE_WITH_STREAM_URL` line
   (or add a new `#EXTINF:-1,Station Name` + URL pair for any station not
   already listed).
5. Refresh the app - no code changes needed.

## Files

- `index.html` - page structure
- `style.css` - styling
- `app.js` - M3U parser + audio player logic
- `playlist.m3u` - the editable channel list (the only file you need to
  touch to add/change stations)
