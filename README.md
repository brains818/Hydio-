# Hydio — Armenian Radio

A no-build-step web app for listening to Armenian radio. **54 stations, 99
stream endpoints**, collected from public internet-radio directories.

## Run it

Browsers block `fetch()` on pages opened directly via `file://`, so serve the
folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

> Serve it over **http://**, not https://, if you want every station to work.
> Roughly half of these stations only publish a plain-`http://` Icecast or
> Shoutcast endpoint, and a page loaded over HTTPS is not allowed to play those
> (mixed content). The app detects this, marks the affected stations
> `http only`, and shows a banner explaining it.

## What's in it

- **Auto-failover** — most stations have 2–4 known endpoints. If one errors out
  or doesn't start within 9 seconds, the player moves to the next one by itself.
- **Search** over station name, Armenian name, frequency, city and genre (`/`
  focuses the box).
- **Genre filters** derived from the data, plus a Favorites filter.
- **Favorites**, last station, volume and mute persist in `localStorage`.
- **Check streams** — probes every station from *your* browser and tags each one
  `online` / `no answer`, so you can see what's actually alive today.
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
