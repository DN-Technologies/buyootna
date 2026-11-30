// Camera's padding needs all four keys
export type CameraPadding = {
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
};

// One place for the map's look and motion, so a device pass tunes numbers
// here instead of hunting through components.
export const MAP_STYLE_URL = 'mapbox://styles/mapbox/streets-v12';

// A pin pops in from 60% (spring) while it fades in; a crowd staggers, capped
// so the last pin of 120 doesn't wait seconds
export const POP_IN = { from: 0.6, fadeMs: 180, staggerMs: 25, maxStagger: 20 } as const;
export const POP_SPRING = { damping: 14, stiffness: 220, mass: 0.8 } as const;
// A tapped pin dips, then springs back up
export const SELECT_DIP = { to: 0.88, ms: 70 } as const;

export const FLY_SELECT_MS = 600;
export const FLY_CLUSTER_MS = 450;
// A tap never zooms the map out; far-away maps come in to at least this
export const SELECT_MIN_ZOOM = 13.5;
const MAX_ZOOM = 18;
const DEFAULT_ZOOM = 11;

// A selected pin tilts the map so the 3D buildings show; deselect levels it
export const SELECT_PITCH = 45;
// 3D buildings grow from here up to +0.7 zoom
export const BUILDINGS_MIN_ZOOM = 14.5;

export const CARD_SLIDE = { inMs: 260, outMs: 200, offset: 220 } as const;
export const MAP_FADE_MS = 300;

// The preview card's height and its gap from the bottom (map.tsx)
export const CARD_HEIGHT = 126;
export const CARD_BOTTOM = 30;
// MapOverlayUI: top inset + 8 + the 40 row + 12 padding, then the chips
// (mt-3 + h-9) = 108; a little air under it
const HEADER_BELOW_INSET = 110;
const CARD_AIR = 40;

// Padding persists on the camera in v11: every setCamera passes one
export const ZERO_PADDING: CameraPadding = {
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
};

/** Delay before the pin at `index` pops in. */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), POP_IN.maxStagger) * POP_IN.staggerMs;
}

/** The visible map between the header and the card: the pin lands there. */
export function selectionPadding(topInset: number): CameraPadding {
  return {
    paddingTop: topInset + HEADER_BELOW_INSET,
    paddingBottom: CARD_BOTTOM + CARD_HEIGHT + CARD_AIR,
    paddingLeft: 0,
    paddingRight: 0,
  };
}

/** A group opens to where it splits, and at least 2 levels closer; never out. */
export function clusterZoom(expansion: number | undefined, current: number | undefined): number {
  return Math.min(MAX_ZOOM, Math.max(expansion ?? 0, (current ?? DEFAULT_ZOOM) + 2));
}

/** A tapped pin: keep the zoom if already close, else come in to the minimum. */
export function selectZoom(current: number | undefined): number {
  return Math.min(MAX_ZOOM, Math.max(current ?? DEFAULT_ZOOM, SELECT_MIN_ZOOM));
}

/** Reduce Motion: the camera jumps instead of flying. */
export function cameraMode(reduced: boolean): 'flyTo' | 'none' {
  return reduced ? 'none' : 'flyTo';
}
