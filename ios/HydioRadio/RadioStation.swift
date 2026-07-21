import Foundation

struct RadioStation: Identifiable, Equatable {
    let id = UUID()
    let name: String
    let url: URL?
    let isPlaceholder: Bool
}
