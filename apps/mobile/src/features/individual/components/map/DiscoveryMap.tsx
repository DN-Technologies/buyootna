import Mapbox, { Camera, MapView, MarkerView, ShapeSource } from '@rnmapbox/maps';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import MapLayers, {
  CLUSTER_LAYER,
  POINT_LAYER,
} from '@/features/individual/components/map/MapLayers';
import {
  ClusterPin,
  CompanyPin,
  ExchangePin,
  PricePin,
} from '@/features/individual/components/map/MapPins';
import type { MapFeatureProperties } from '@/features/individual/utils/mockGeoJSON';

// Initialize Mapbox with PUBLIC token
Mapbox.setAccessToken(
  process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    'pk.eyJ1IjoiY29uc3R5b3Vzc2VmIiwiYSI6ImNtcmh2dTZ3azFrNzczMHNldzNyc2hia3gifQ.VteDtFkHHKEsyVL004WSkQ',
);

// Kuwait Coordinates (Longitude, Latitude)
const INITIAL_COORDINATES = [47.9774, 29.3759];
// Drawn as views: never more than this many at once
const MAX_VISIBLE_PINS = 120;

export interface MapBounds {
  ne: number[]; // North East [lnt, lat]
  sw: number[]; // South West [lnt, lat]
}

type PinFeature = GeoJSON.Feature<GeoJSON.Point, MapFeatureProperties>;
type ClusterFeature = GeoJSON.Feature<
  GeoJSON.Point,
  { cluster: true; cluster_id: number; point_count: number }
>;

interface DiscoveryMapProps {
  geoJSON: GeoJSON.FeatureCollection<GeoJSON.Point, MapFeatureProperties>;
  onBoundsChanged: (bounds: MapBounds) => void;
  selectedId: string | null;
  onMarkerPress: (feature: PinFeature) => void;
  // شركات: clusters read «18+ شركة»
  companies?: boolean;
  // A tap on the map itself (not a pin): closes the card
  onMapPress?: () => void;
}

export default function DiscoveryMap({
  geoJSON,
  onBoundsChanged,
  selectedId,
  onMarkerPress,
  companies = false,
  onMapPress,
}: DiscoveryMapProps) {
  const mapRef = useRef<MapView>(null);
  const sourceRef = useRef<ShapeSource>(null);
  const cameraRef = useRef<Camera>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [pins, setPins] = useState<PinFeature[]>([]);
  const [clusters, setClusters] = useState<ClusterFeature[]>([]);

  const emitBounds = useCallback(async () => {
    if (!mapRef.current) return;

    try {
      const bounds = await mapRef.current.getVisibleBounds();
      onBoundsChanged({
        ne: bounds[0],
        sw: bounds[1],
      });
    } catch (error) {
      console.warn('Failed to get map bounds:', error);
    }
  }, [onBoundsChanged]);

  // What the layers have on screen now: clusters and single pins
  const refreshVisible = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const [shownClusters, shownPins] = await Promise.all([
        map.queryRenderedFeaturesInRect([], [], [CLUSTER_LAYER]),
        map.queryRenderedFeaturesInRect([], [], [POINT_LAYER]),
      ]);
      const seen = new Set<string | number>();
      const uniqueBy = <T extends GeoJSON.Feature>(list: T[], key: (f: T) => string | number) =>
        list.filter((f) => {
          const k = key(f);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      setClusters(
        uniqueBy(
          (shownClusters?.features ?? []) as ClusterFeature[],
          (f) => `c${f.properties.cluster_id}`,
        ).slice(0, MAX_VISIBLE_PINS),
      );
      setPins(
        uniqueBy(
          (shownPins?.features ?? []) as PinFeature[],
          (f) => f.properties.id,
        ).slice(0, MAX_VISIBLE_PINS),
      );
    } catch {
      // Not ready yet: the next idle tries again
    }
  }, []);

  // New pins (another tab, filters): wait for the layers to lay them out
  useEffect(() => {
    if (!isMapReady) return;
    const timer = setTimeout(() => void refreshVisible(), 350);
    return () => clearTimeout(timer);
  }, [geoJSON, isMapReady, refreshVisible]);

  const handleRegionDidChange = async () => {
    if (!isMapReady) return;
    await emitBounds();
  };

  const handleMapReady = async () => {
    setIsMapReady(true);
    await emitBounds();
  };

  // A group opens up to the zoom where it splits
  const openCluster = async (cluster: ClusterFeature) => {
    try {
      const [expansion, current] = await Promise.all([
        sourceRef.current?.getClusterExpansionZoom(cluster).catch(() => undefined),
        mapRef.current?.getZoom(),
      ]);
      // Always in: where the group splits, and at least 2 levels closer
      const zoom = Math.min(18, Math.max(expansion ?? 0, (current ?? 11) + 2));
      cameraRef.current?.setCamera({
        centerCoordinate: cluster.geometry.coordinates,
        zoomLevel: zoom,
        animationMode: 'easeTo',
        animationDuration: 400,
      });
    } catch {
      // Leave the camera where it is
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        styleURL="mapbox://styles/mapbox/light-v11"
        logoEnabled={false}
        compassEnabled={false}
        attributionEnabled={false}
        scaleBarEnabled={false}
        onDidFinishLoadingMap={handleMapReady}
        onRegionDidChange={handleRegionDidChange}
        onMapIdle={() => void refreshVisible()}
        onPress={onMapPress}
      >
        <Camera
          ref={cameraRef}
          // Only the starting view: as live props they pulled the camera
          // back to zoom 11 on every re-render (a tap on a group zoomed out)
          defaultSettings={{ centerCoordinate: INITIAL_COORDINATES, zoomLevel: 11 }}
          minZoomLevel={8}
          maxZoomLevel={18}
        />

        {isMapReady && <MapLayers ref={sourceRef} geoJSON={geoJSON} />}

        {clusters.map((cluster) => (
          <MarkerView
            key={`c${cluster.properties.cluster_id}`}
            coordinate={cluster.geometry.coordinates}
            anchor={{ x: 0.5, y: 0.5 }}
            allowOverlap
          >
            <ClusterPin
              testID="map-cluster"
              count={cluster.properties.point_count}
              companies={companies}
              onPress={() => void openCluster(cluster)}
            />
          </MarkerView>
        ))}

        {pins.map((pin) => {
          const p = pin.properties;
          const selected = p.id === selectedId;
          const press = () => onMarkerPress(pin);
          return (
            <MarkerView
              key={p.id}
              coordinate={pin.geometry.coordinates}
              // A price pin hangs from its stem's top; the others are centred
              anchor={p.type === 'sell' || p.type === 'rent' ? { x: 0.5, y: 0 } : { x: 0.5, y: 0.5 }}
              allowOverlap
              isSelected={selected}
            >
              {p.type === 'company' ? (
                <CompanyPin
                  testID={`map-pin-${p.id}`}
                  logoUrl={p.logoId}
                  name={p.name}
                  rating={p.rating}
                  selected={selected}
                  onPress={press}
                />
              ) : p.type === 'exchange' ? (
                <ExchangePin testID={`map-pin-${p.id}`} selected={selected} onPress={press} />
              ) : (
                <PricePin
                  testID={`map-pin-${p.id}`}
                  label={p.priceLabel}
                  selected={selected}
                  onPress={press}
                />
              )}
            </MarkerView>
          );
        })}
      </MapView>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  map: {
    flex: 1,
  },
});
