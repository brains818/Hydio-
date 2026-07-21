import SwiftUI

struct ContentView: View {
    @StateObject private var player = RadioPlayer()
    @State private var stations: [RadioStation] = []
    @State private var searchText = ""

    private var filteredStations: [RadioStation] {
        guard !searchText.isEmpty else { return stations }
        return stations.filter { $0.name.localizedCaseInsensitiveContains(searchText) }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                if stations.isEmpty {
                    Spacer()
                    VStack(spacing: 8) {
                        Image(systemName: "dot.radiowaves.left.and.right")
                            .font(.largeTitle)
                            .foregroundStyle(.secondary)
                        Text("playlist.m3u has no stations.")
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                } else {
                    List(filteredStations) { station in
                        StationRow(station: station, isActive: player.currentStation?.id == station.id)
                            .contentShape(Rectangle())
                            .onTapGesture {
                                guard !station.isPlaceholder else { return }
                                player.play(station)
                            }
                    }
                    .listStyle(.plain)
                    .searchable(text: $searchText, prompt: "Search stations")
                }

                PlayerBar(player: player)
            }
            .navigationTitle("🇦🇲 Hydio Radio")
            .onAppear {
                stations = PlaylistLoader.loadBundledStations()
            }
        }
    }
}

private struct StationRow: View {
    let station: RadioStation
    let isActive: Bool

    var body: some View {
        HStack {
            Text(station.name)
                .foregroundStyle(station.isPlaceholder ? .secondary : .primary)
            Spacer()
            Image(systemName: station.isPlaceholder ? "exclamationmark.triangle" : (isActive ? "waveform" : "play.fill"))
                .foregroundStyle(station.isPlaceholder ? .secondary : (isActive ? .orange : .secondary))
        }
        .opacity(station.isPlaceholder ? 0.5 : 1)
        .padding(.vertical, 4)
    }
}

private struct PlayerBar: View {
    @ObservedObject var player: RadioPlayer

    var body: some View {
        VStack(spacing: 8) {
            Divider()
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(player.currentStation?.name ?? "Select a station")
                        .font(.headline)
                        .lineLimit(1)
                    Text(stateLabel)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Button {
                    player.togglePlayPause()
                } label: {
                    Image(systemName: playPauseIcon)
                        .font(.title)
                }
                .disabled(player.currentStation == nil)
            }
            HStack {
                Image(systemName: "speaker.fill").foregroundStyle(.secondary)
                Slider(value: $player.volume, in: 0...1)
                Image(systemName: "speaker.wave.3.fill").foregroundStyle(.secondary)
            }
        }
        .padding()
        .background(.bar)
    }

    private var stateLabel: String {
        switch player.state {
        case .idle: return ""
        case .loading: return "Buffering..."
        case .playing: return "Playing"
        case .paused: return "Paused"
        case .error(let message): return "Error: \(message)"
        }
    }

    private var playPauseIcon: String {
        switch player.state {
        case .playing, .loading: return "pause.circle.fill"
        default: return "play.circle.fill"
        }
    }
}

#Preview {
    ContentView()
}
