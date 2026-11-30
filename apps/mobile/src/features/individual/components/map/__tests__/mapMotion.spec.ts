import {
  BUILDINGS_MIN_ZOOM,
  cameraMode,
  CARD_BOTTOM,
  CARD_HEIGHT,
  clusterZoom,
  POP_IN,
  SELECT_MIN_ZOOM,
  SELECT_PITCH,
  selectionPadding,
  selectZoom,
  staggerDelay,
  ZERO_PADDING,
} from '../mapMotion';

describe('map motion helpers', () => {
  it('staggers pins and caps the wait for a crowd', () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(2)).toBe(2 * POP_IN.staggerMs);
    expect(staggerDelay(500)).toBe(POP_IN.maxStagger * POP_IN.staggerMs);
  });

  it('pads the camera on all four sides, clear of the header and the card', () => {
    const padding = selectionPadding(47);
    expect(Object.keys(padding).sort()).toEqual(
      ['paddingBottom', 'paddingLeft', 'paddingRight', 'paddingTop'],
    );
    expect(padding.paddingTop).toBe(47 + 110);
    expect(padding.paddingBottom).toBeGreaterThan(CARD_BOTTOM + CARD_HEIGHT);
    expect(Object.values(ZERO_PADDING)).toEqual([0, 0, 0, 0]);
  });

  it('never zooms out when a group opens', () => {
    expect(clusterZoom(undefined, undefined)).toBe(13);
    expect(clusterZoom(12, 15)).toBe(17);
    expect(clusterZoom(16, 12)).toBe(16);
    expect(clusterZoom(30, 17)).toBe(18);
  });

  it('never zooms out when a pin is selected', () => {
    expect(selectZoom(10)).toBe(SELECT_MIN_ZOOM);
    expect(selectZoom(16)).toBe(16);
    expect(selectZoom(undefined)).toBe(SELECT_MIN_ZOOM);
    expect(selectZoom(20)).toBe(18);
  });

  it('jumps instead of flying with Reduce Motion', () => {
    expect(cameraMode(true)).toBe('none');
    expect(cameraMode(false)).toBe('flyTo');
  });

  it('tilts a selected pin where the 3D buildings have grown', () => {
    expect(SELECT_PITCH).toBe(45);
    expect(BUILDINGS_MIN_ZOOM).toBe(14.5);
    // The select zoom may be below the buildings: they grow in as it ends
    expect(SELECT_MIN_ZOOM + 1).toBeGreaterThanOrEqual(BUILDINGS_MIN_ZOOM);
  });
});
