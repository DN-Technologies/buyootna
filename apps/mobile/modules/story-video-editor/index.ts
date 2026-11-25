export interface TrimVideoOptions {
  startMs: number;
  endMs: number;
  // Drop the sound track
  muted: boolean;
  // Compress: bits per second for the picture and the sound (builds with
  // `bitrateControl` only; older ones ignore them)
  videoBitrate?: number;
  audioBitrate?: number;
}

export interface TrimmedVideo {
  // file:// in the app's cache
  uri: string;
  sizeBytes: number;
  durationMs: number;
}

export interface StoryVideoEditorNative {
  trimVideo(uri: string, options: TrimVideoOptions): Promise<TrimmedVideo>;
  // App 1.8.0 on: trimVideo honours videoBitrate / audioBitrate
  bitrateControl?: boolean;
}
