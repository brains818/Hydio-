# Hydio — Armenian Radio

A no-build-step web app for listening to Armenian radio. **56 stations, 92
stream endpoints**, collected from public internet-radio directories. 34 of
them are marked <kbd>curated</kbd>: their primary URL comes from a
one-working-stream-per-station list rather than a raw directory scrape, and
those sort to the top.

## Run it

Browsers block `fetch()` on pages opened directly via `file://`, so serve the
folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

> Serve it over **http://**, not https://, if you want every station to work.
> 22 of the 54 stations only publish a plain-`http://` Icecast or Shoutcast
> endpoint, and a page loaded over HTTPS is not allowed to play those (mixed
> content). The app detects this, marks the affected stations `http only`, and
> shows a banner explaining it. Over `http://` you get all 54; over HTTPS, 32.

## On an iPhone (or any phone)

The app is mobile-first: safe-area aware so the player bar clears the home
indicator, one card per row, swipeable genre chips, and it installs to the home
screen (`manifest.json` + apple-touch-icon) so it opens fullscreen without
Safari chrome.

**Best option — same Wi-Fi, all 54 stations.** On your computer:

```bash
python3 -m http.server 8000          # in this folder
ipconfig getifaddr en0               # macOS: your LAN IP, e.g. 192.168.1.24
hostname -I                          # Linux equivalent
```

Then open `http://192.168.1.24:8000` in Safari on the phone. Because it's plain
HTTP, nothing is blocked. Tap **Share → Add to Home Screen** to install it.

**Or host it — 32 stations.** Enable GitHub Pages for this repo (Settings →
Pages → deploy from branch), and the published `https://…github.io/…` URL works
from anywhere. The 22 http-only stations will be greyed out there; that's a
browser rule, not something the app can work around.

Notes for iOS specifically:

- iOS ignores scripted volume changes, so the volume slider is hidden on small
  screens — use the hardware buttons.
- Audio keeps playing when you switch apps or lock the phone, and the
  lock-screen controls show the station name and logo (Media Session).
- Safari requires a tap before any audio starts, so the app never autoplays on
  load; after a reload it restores your last station and waits for play.

## What's in it

- **Auto-failover** — most stations have 2–4 known endpoints. If one errors out
  or doesn't start within 9 seconds, the player moves to the next one by itself.
- **↗ direct play** — every station card has a ↗ link that opens the raw stream
  in a new tab. Mixed-content and CSP rules govern what a *page* may load as a
  subresource; neither applies to a top-level navigation. So ↗ plays all 54
  stations from any host, including the http-only ones on an HTTPS page and
  anywhere in-page audio is blocked outright.
- **Search** over station name, Armenian name, frequency, city and genre (`/`
  focuses the box).
- **Genre filters** derived from the data, plus a Favorites filter.
- **Favorites**, last station, volume and mute persist in `localStorage`.
- **Check streams** — probes every station from *your* browser and tags each one
  `online` / `no answer`, so you can see what's actually alive today. If nothing
  at all responds, the run is discarded rather than branding all 56 stations
  dead: no response across dozens of independent hosts means the page can't load
  external audio, which says nothing about the stations.
- **Sleep timer**, keyboard shortcuts (space, ←/→, `f`, `/`), and Media Session
  integration so OS media keys and lock-screen controls work.

## The station list

`stations.json` is the single source of truth:

```json
{
  "id": "radio-van",
  "name": "Radio Van",
  "nameHy": "Ռադիո Վան",
  "freq": "103.0 FM",
  "city": "Yerevan",
  "tags": ["music", "pop", "armenian"],
  "homepage": "https://radiovan.fm/",
  "logo": "https://…",
  "streams": ["https://…", "http://media.radiovan.am:8000/96_stereo"]
}
```

`streams` is ordered best-first; HTTPS endpoints come first so they survive
being served from an HTTPS page.

Coverage includes the national broadcasters (Public Radio of Armenia,
Lratvakan, Radio Azatutyun), the big Yerevan music stations (Radio Van, Lav
Radio, Kiss FM, Radio Aurora, Radio Hay, Radio Jan, MFM, XFM, Vem, Yerevan FM,
Radio Marshall…), web-only outlets (the IMusic.am channels, Online Radio
Armenia), Christian radio (Radio Mariam, Bashde, Armenian Gospel Radio),
diaspora stations (Nor Radyo in Istanbul, Armenian Pulse, Armenian Net Radio)
and the Russian-language relays carried in Armenia.

### Where the data came from

Stream URLs were cross-referenced across seven public directory dumps —
radiostationslive.com, live-radio-24, raddio.net, pcradio/fmcube,
live-onlineradio, oi-radio and radio-volna — via the aggregated M3U mirrors in
[junguler/m3u-radio-music-playlists](https://github.com/junguler/m3u-radio-music-playlists).
Entries that turned out to be from the *other* Armenia (the city in Colombia)
were dropped.

**These URLs have not been play-tested from this repo** — the environment this
was built in has no outbound access to streaming hosts. That's exactly what the
**Check streams** button is for: run it once in your browser and the list will
tell you which endpoints are currently up. Independent stations change hosting
often, so expect some churn.

#### Why no `stream.pcradio.ru` URLs

An earlier revision used `stream.pcradio.ru/*-med` endpoints as the primary
stream for 13 stations, including Public Radio of Armenia, Radio Van and Radio
Hay, because they were the only HTTPS option available. They are app-gated:
PCRADIO signs them per session, so they do not play from a browser. They have
all been removed. Preferring HTTPS is still the tie-breaker between endpoints
that work — never a reason to pick one that doesn't.

### Editing the list

1. Edit `stations.json` (add a station, or add a URL to an existing `streams`
   array).
2. Regenerate the M3U files:

   ```bash
   node tools/generate-playlist.js
   ```

3. Reload the app.

## Files

| File | Purpose |
| --- | --- |
| `stations.json` | The station database — the only file you normally edit |
| `index.html` / `style.css` / `app.js` | The web app |
| `playlist.m3u` | Generated M3U for VLC/mpv and the iOS app |
| `tools/generate-playlist.js` | Regenerates the M3U files from `stations.json` |
| `ios/` | SwiftUI app that plays the same bundled playlist |

## iOS app

`ios/HydioRadio` is a small SwiftUI player that reads the same bundled
`playlist.m3u` (regenerated alongside the web one). Its `Info.plist` already
sets `NSAllowsArbitraryLoadsForMedia`, so the plain-`http://` stations play
there without the mixed-content restriction the web app runs into. See
`ios/README.md`.
