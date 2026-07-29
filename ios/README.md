# Hydio Radio - iOS (SwiftUI)

Native SwiftUI/AVFoundation port of the web app, sharing the same
`playlist.m3u` (54 Armenian stations, generated from the top-level
`stations.json`). Caveat: this project was built in a Linux sandbox with no
Xcode and no Swift toolchain, so **it has not been compiled or run**. Open it
in Xcode on a Mac to build and test it.

## Open and run

1. Open `HydioRadio.xcodeproj` in Xcode (15+ recommended, targets iOS 16+).
2. Select a simulator (or your device) and hit Run (⌘R).
3. On first run Xcode will ask you to pick a signing team - pick your
   personal team (or "None" for simulator-only runs).
4. Tap any station (**Public Radio of Armenia** or **Radio Van** are good
   first tries) to confirm playback works end to end.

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

## Adding or changing stations

Don't edit `HydioRadio/playlist.m3u` directly - it is generated. Edit
`stations.json` at the repo root, then run:

```bash
node tools/generate-playlist.js
```

which rewrites both the web and the iOS copies. Rebuild in Xcode - no code
changes needed.

Note that the bundled playlist carries one endpoint per station. Alternate
endpoints for the same station are preserved as `# alt:` comment lines (the
web player uses them for automatic failover); if a station stops working on
iOS, swapping in one of its `# alt:` URLs is the first thing to try.

## Known limitations from being built without Xcode

- No app icon image is bundled (just an empty `AppIcon.appiconset`) - Xcode
  will show a placeholder icon and a build warning until you add one.
- The `.xcodeproj` was hand-written (not exported from Xcode) since Xcode
  itself isn't available in this environment. It's a plain single-target
  SwiftUI app with no unusual settings, but if Xcode flags anything on
  first open, project settings > target "HydioRadio" is where to fix it.
