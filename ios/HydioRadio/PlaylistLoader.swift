import Foundation

enum PlaylistLoader {
    static let placeholderMarker = "REPLACE_WITH_STREAM_URL"

    static func loadBundledStations() -> [RadioStation] {
        guard let fileURL = Bundle.main.url(forResource: "playlist", withExtension: "m3u"),
              let text = try? String(contentsOf: fileURL, encoding: .utf8) else {
            return []
        }
        return parse(text)
    }

    static func parse(_ text: String) -> [RadioStation] {
        var stations: [RadioStation] = []
        var pendingName: String?

        for rawLine in text.split(separator: "\n", omittingEmptySubsequences: false) {
            let line = rawLine.trimmingCharacters(in: .whitespaces)
            if line.isEmpty || line.hasPrefix("#EXTM3U") { continue }

            if line.hasPrefix("#EXTINF") {
                if let commaIndex = line.firstIndex(of: ",") {
                    pendingName = String(line[line.index(after: commaIndex)...])
                        .trimmingCharacters(in: .whitespaces)
                } else {
                    pendingName = "Unnamed station"
                }
                continue
            }

            if line.hasPrefix("#") { continue }

            let isPlaceholder = line == placeholderMarker
            let url = isPlaceholder ? nil : URL(string: line)
            stations.append(
                RadioStation(
                    name: pendingName ?? line,
                    url: url,
                    isPlaceholder: isPlaceholder || url == nil
                )
            )
            pendingName = nil
        }
        return stations
    }
}
