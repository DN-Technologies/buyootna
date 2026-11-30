import { CircleLayer, ShapeSource } from '@rnmapbox/maps';
import { forwardRef } from 'react';

import type { MapFeatureProperties } from '@/features/individual/utils/mockGeoJSON';

// The layers only group and place the pins: they are drawn as views
// (MapPins) over whatever these report on screen, so they look as in
// Figma (Cairo, shadows, logos). Invisible, but still laid out and queried.
export const CLUSTER_LAYER = 'pins-clusters';
export const POINT_LAYER = 'pins-points';

interface MapLayersProps {
  geoJSON: GeoJSON.FeatureCollection<GeoJSON.Point, MapFeatureProperties>;
}

const MapLayers = forwardRef<ShapeSource, MapLayersProps>(({ geoJSON }, ref) => (
  <ShapeSource
    ref={ref}
    id="propertiesSource"
    shape={geoJSON}
    cluster
    // About a pin's width: pins that would overlap are grouped
    clusterRadius={45}
    clusterMaxZoomLevel={14}
  >
    <CircleLayer
      id={CLUSTER_LAYER}
      filter={['has', 'point_count']}
      style={{ circleRadius: 23, circleOpacity: 0.01, circleStrokeOpacity: 0 }}
    />
    <CircleLayer
      id={POINT_LAYER}
      filter={['!', ['has', 'point_count']]}
      style={{ circleRadius: 12, circleOpacity: 0.01, circleStrokeOpacity: 0 }}
    />
  </ShapeSource>
));
MapLayers.displayName = 'MapLayers';

export default MapLayers;
