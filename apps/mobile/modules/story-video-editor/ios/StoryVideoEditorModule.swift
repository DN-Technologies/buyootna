import AVFoundation
import ExpoModulesCore

struct TrimOptions: Record {
  @Field var startMs: Double = 0
  @Field var endMs: Double = 0
  @Field var muted: Bool = false
  // Compress: bits per second (0 = the export preset's own, as before)
  @Field var videoBitrate: Double = 0
  @Field var audioBitrate: Double = 0
}

/**
 Cuts a story video to [startMs, endMs] (and drops its sound when muted),
 re-encoded as an MP4 of at most 720p, so a longer video can become a story
 of 30 seconds or less before it is uploaded.
 */
public class StoryVideoEditorModule: Module {
  public func definition() -> ModuleDefinition {
    Name("StoryVideoEditor")

    // App builds with this can compress (videoBitrate); 1.7.0's can't
    Constants(["bitrateControl": true])

    AsyncFunction("trimVideo") { (uri: URL, options: TrimOptions, promise: Promise) in
      let asset = AVURLAsset(url: uri)
      let range = CMTimeRange(
        start: CMTime(seconds: options.startMs / 1000, preferredTimescale: 600),
        end: CMTime(seconds: options.endMs / 1000, preferredTimescale: 600)
      )
      // A set bitrate: re-encoded by hand (export presets can't take one)
      if options.videoBitrate > 0 {
        StoryVideoCompressor(
          asset: asset, range: range, muted: options.muted,
          videoBitrate: Int(options.videoBitrate),
          audioBitrate: Int(options.audioBitrate > 0 ? options.audioBitrate : 128_000),
          promise: promise
        ).start()
        return
      }
      let composition = AVMutableComposition()

      guard
        let sourceVideo = asset.tracks(withMediaType: .video).first,
        let video = composition.addMutableTrack(
          withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
      else {
        promise.reject("ERR_STORY_TRIM", "The video has no picture track")
        return
      }

      do {
        try video.insertTimeRange(range, of: sourceVideo, at: .zero)
        // Keeps a portrait recording upright
        video.preferredTransform = sourceVideo.preferredTransform
        if !options.muted,
          let sourceAudio = asset.tracks(withMediaType: .audio).first,
          let audio = composition.addMutableTrack(
            withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)
        {
          try audio.insertTimeRange(range, of: sourceAudio, at: .zero)
        }
      } catch {
        promise.reject("ERR_STORY_TRIM", error.localizedDescription)
        return
      }

      guard
        let export = AVAssetExportSession(
          asset: composition, presetName: AVAssetExportPreset1280x720)
      else {
        promise.reject("ERR_STORY_TRIM", "The video can't be exported")
        return
      }
      let output = FileManager.default.temporaryDirectory
        .appendingPathComponent("story-\(UUID().uuidString).mp4")
      export.outputURL = output
      export.outputFileType = .mp4
      export.shouldOptimizeForNetworkUse = true

      export.exportAsynchronously {
        guard export.status == .completed else {
          try? FileManager.default.removeItem(at: output)
          promise.reject(
            "ERR_STORY_TRIM", export.error?.localizedDescription ?? "The video couldn't be cut")
          return
        }
        let size =
          (try? FileManager.default.attributesOfItem(atPath: output.path)[.size] as? NSNumber)?
          .doubleValue ?? 0
        promise.resolve([
          "uri": output.absoluteString,
          "sizeBytes": size,
          "durationMs": CMTimeGetSeconds(range.duration) * 1000,
        ])
      }
    }
  }
}

/**
 Re-encodes [range] of a video as an H.264 MP4 with its short side at most
 720 px and the given average bitrate (AAC sound unless muted), keeping it
 upright. AVAssetReader decodes, AVAssetWriter encodes and scales.
 */
private final class StoryVideoCompressor {
  private let asset: AVAsset
  private let range: CMTimeRange
  private let muted: Bool
  private let videoBitrate: Int
  private let audioBitrate: Int
  private let promise: Promise
  private let output = FileManager.default.temporaryDirectory
    .appendingPathComponent("story-\(UUID().uuidString).mp4")

  init(
    asset: AVAsset, range: CMTimeRange, muted: Bool,
    videoBitrate: Int, audioBitrate: Int, promise: Promise
  ) {
    self.asset = asset
    self.range = range
    self.muted = muted
    self.videoBitrate = videoBitrate
    self.audioBitrate = audioBitrate
    self.promise = promise
  }

  private func fail(_ message: String) {
    try? FileManager.default.removeItem(at: output)
    promise.reject("ERR_STORY_TRIM", message)
  }

  /// Even sizes (H.264 needs them), short side at most 720, never larger.
  private static func outputSize(_ natural: CGSize) -> CGSize {
    let w = abs(natural.width)
    let h = abs(natural.height)
    let short = min(w, h)
    let scale = short > 720 ? 720 / short : 1
    let even = { (v: CGFloat) -> CGFloat in max(2, (v * scale / 2).rounded() * 2) }
    return CGSize(width: even(w), height: even(h))
  }

  func start() {
    guard let sourceVideo = asset.tracks(withMediaType: .video).first else {
      fail("The video has no picture track")
      return
    }
    // Within the file (the end can be a few ms past it)
    let end = CMTimeMinimum(range.end, asset.duration)
    let timeRange = CMTimeRange(start: range.start, end: end)

    let reader: AVAssetReader
    let writer: AVAssetWriter
    do {
      reader = try AVAssetReader(asset: asset)
      writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
    } catch {
      fail(error.localizedDescription)
      return
    }
    reader.timeRange = timeRange
    writer.shouldOptimizeForNetworkUse = true

    let videoOut = AVAssetReaderTrackOutput(
      track: sourceVideo,
      outputSettings: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange
      ])
    videoOut.alwaysCopiesSampleData = false
    let size = Self.outputSize(sourceVideo.naturalSize)
    let videoIn = AVAssetWriterInput(
      mediaType: .video,
      outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: size.width,
        AVVideoHeightKey: size.height,
        AVVideoScalingModeKey: AVVideoScalingModeResizeAspectFill,
        AVVideoCompressionPropertiesKey: [
          AVVideoAverageBitRateKey: videoBitrate,
          AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
          AVVideoMaxKeyFrameIntervalDurationKey: 2,
        ],
      ])
    videoIn.expectsMediaDataInRealTime = false
    // Keeps a portrait recording upright
    videoIn.transform = sourceVideo.preferredTransform
    guard reader.canAdd(videoOut), writer.canAdd(videoIn) else {
      fail("The video can't be compressed")
      return
    }
    reader.add(videoOut)
    writer.add(videoIn)

    var pairs: [(AVAssetReaderOutput, AVAssetWriterInput)] = [(videoOut, videoIn)]
    if !muted, let sourceAudio = asset.tracks(withMediaType: .audio).first {
      let audioOut = AVAssetReaderTrackOutput(
        track: sourceAudio, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM])
      let audioIn = AVAssetWriterInput(
        mediaType: .audio,
        outputSettings: [
          AVFormatIDKey: kAudioFormatMPEG4AAC,
          AVNumberOfChannelsKey: 2,
          AVSampleRateKey: 44_100,
          AVEncoderBitRateKey: audioBitrate,
        ])
      audioIn.expectsMediaDataInRealTime = false
      if reader.canAdd(audioOut), writer.canAdd(audioIn) {
        reader.add(audioOut)
        writer.add(audioIn)
        pairs.append((audioOut, audioIn))
      }
    }

    guard writer.startWriting() else {
      fail(writer.error?.localizedDescription ?? "The video can't be compressed")
      return
    }
    guard reader.startReading() else {
      writer.cancelWriting()
      fail(reader.error?.localizedDescription ?? "The video can't be read")
      return
    }
    writer.startSession(atSourceTime: timeRange.start)

    let group = DispatchGroup()
    for (index, (out, input)) in pairs.enumerated() {
      group.enter()
      let queue = DispatchQueue(label: "story-video-compress-\(index)")
      var done = false
      input.requestMediaDataWhenReady(on: queue) {
        while input.isReadyForMoreMediaData && !done {
          if reader.status == .reading, let sample = out.copyNextSampleBuffer() {
            if !input.append(sample) {
              reader.cancelReading()
            }
          } else {
            done = true
            input.markAsFinished()
            group.leave()
          }
        }
      }
    }

    group.notify(queue: .global()) { [self] in
      if reader.status == .failed || reader.status == .cancelled
        || writer.status == .failed
      {
        writer.cancelWriting()
        fail(
          writer.error?.localizedDescription ?? reader.error?.localizedDescription
            ?? "The video couldn't be compressed")
        return
      }
      writer.finishWriting { [self] in
        guard writer.status == .completed else {
          fail(writer.error?.localizedDescription ?? "The video couldn't be compressed")
          return
        }
        let bytes =
          (try? FileManager.default.attributesOfItem(atPath: output.path)[.size] as? NSNumber)?
          .doubleValue ?? 0
        promise.resolve([
          "uri": output.absoluteString,
          "sizeBytes": bytes,
          "durationMs": CMTimeGetSeconds(timeRange.duration) * 1000,
        ])
      }
    }
  }
}
