# Hydio Radio - iOS (SwiftUI)

Native SwiftUI/AVFoundation port of the web app, same playlist model and the
same caveat: this project was built in a Linux sandbox with no Xcode, no
Swift toolchain, and no internet access to arm-radio.com, so **it has not
been compiled or run**. Open it in Xcode on a Mac to build and test it.

## Open and run

1. Open `HydioRadio.xcodeproj` in Xcode (15+ recommended, targets iOS 16+).
2. Select a simulator (or your device) and hit Run (⌘R).
3. On first run Xcode will ask you to pick a signing team - pick your
   personal team (or "None" for simulator-only runs).
4. Tap the **"TEST STREAM - SomaFM Groove Salad"** row to confirm playback
   works end to end.

## Project layout

- `HydioRadio/HydioRadioApp.swift` - app entry point
- `HydioRadio/ContentView.swift` - station list + player bar UI
- `HydioRadio/RadioStation.swift` - station model
- `HydioRadio/PlaylistLoader.swift` - parses the bundled `playlist.m3u`
- `HydioRadio/RadioPlayer.swift` - `AVPlayer`-backed playback engine
  (`ObservableObject`, publishes loading/playing/paused/error state)
- `HydioRadio/playlist.m3u` - the editable channel list, bundled as a
  resource
- `HydioRadio/Info.plist` - declares background audio playback and an
  ATS exception for HTTP media streams (`NSAllowsArbitraryLoadsForMedia`)

## Adding real Armenian stations

Same process as the web app: get real stream URLs from arm-radio.com (see
the top-level `README.md`), then edit `HydioRadio/playlist.m3u`, replacing
`REPLACE_WITH_STREAM_URL` lines with real `https://...` (or `http://...`)
stream URLs. Rebuild in Xcode - no code changes needed.

## Known limitations from being built without Xcode

- No app icon image is bundled (just an empty `AppIcon.appiconset`) - Xcode
  will show a placeholder icon and a build warning until you add one.
- The `.xcodeproj` was hand-written (not exported from Xcode) since Xcode
  itself isn't available in this environment. It's a plain single-target
  SwiftUI app with no unusual settings, but if Xcode flags anything on
  first open, project settings > target "HydioRadio" is where to fix it.
