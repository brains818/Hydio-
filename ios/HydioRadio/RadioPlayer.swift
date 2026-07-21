import AVFoundation
import Foundation

enum PlaybackState {
    case idle
    case loading
    case playing
    case paused
    case error(String)
}

final class RadioPlayer: ObservableObject {
    @Published private(set) var state: PlaybackState = .idle
    @Published private(set) var currentStation: RadioStation?
    @Published var volume: Float = 0.8 {
        didSet { player?.volume = volume }
    }

    private var player: AVPlayer?
    private var currentItem: AVPlayerItem?
    private var statusObservation: NSKeyValueObservation?
    private var rateObservation: NSKeyValueObservation?

    init() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    func play(_ station: RadioStation) {
        guard let url = station.url else { return }

        statusObservation?.invalidate()
        rateObservation?.invalidate()

        currentStation = station
        state = .loading

        let item = AVPlayerItem(url: url)
        currentItem = item
        let newPlayer = AVPlayer(playerItem: item)
        newPlayer.volume = volume
        player = newPlayer

        statusObservation = item.observe(\.status, options: [.new]) { [weak self] item, _ in
            guard let self else { return }
            DispatchQueue.main.async {
                guard self.currentItem === item else { return }
                if item.status == .failed {
                    self.state = .error(item.error?.localizedDescription ?? "Stream error")
                }
            }
        }

        rateObservation = newPlayer.observe(\.timeControlStatus, options: [.new]) { [weak self] player, _ in
            guard let self else { return }
            DispatchQueue.main.async {
                guard self.currentItem?.status != .failed else { return }
                switch player.timeControlStatus {
                case .playing:
                    self.state = .playing
                case .paused:
                    self.state = .paused
                case .waitingToPlayAtSpecifiedRate:
                    self.state = .loading
                @unknown default:
                    break
                }
            }
        }

        newPlayer.play()
    }

    func togglePlayPause() {
        guard let player else { return }
        if player.timeControlStatus == .paused {
            player.play()
        } else {
            player.pause()
        }
    }
}
