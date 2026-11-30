import Mapbox, { Camera, FillExtrusionLayer, MapView, MarkerView, ShapeSource } from '@rnmapbox/maps';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MapLayers, {
  CLUSTER_LAYER,
  POINT_LAYER,
} from '@/features/individual/components/map/MapLayers';
import {
  BUILDINGS_MIN_ZOOM,
  cameraMode,
  clusterZoom,
  FLY_CLUSTER_MS,
  FLY_SELECT_MS,
  MAP_FADE_MS,
  MAP_STYLE_URL,
  SELECT_PITCH,
  selectionPadding,
  selectZoom,
  ZERO_PADDING,
} from '@/features/individual/components/map/mapMotion';
import {
  AnimatedPin,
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
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // A cover over the map's blank first frames; fades out once it has loaded
  const cover = useSharedValue(1);
  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.value }));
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
    cover.value = reduced ? 0 : withTiming(0, { duration: MAP_FADE_MS });
    await emitBounds();
  };

  // A group opens up to the zoom where it splits
  const openCluster = async (cluster: ClusterFeature) => {
    try {
      const [expansion, current] = await Promise.all([
        sourceRef.current?.getClusterExpansionZoom(cluster).catch(() => undefined),
        mapRef.current?.getZoom(),
      ]);
      cameraRef.current?.setCamera({
        centerCoordinate: cluster.geometry.coordinates,
        zoomLevel: clusterZoom(expansion, current),
        // Padding stays on the camera: a group opens at the map's centre
        padding: ZERO_PADDING,
        pitch: 0,
        animationMode: cameraMode(reduced),
        animationDuration: FLY_CLUSTER_MS,
      });
    } catch {
      // Leave the camera where it is
    }
  };

  // Closing the card levels the map and drops the card's padding
  const hadSelection = useRef(false);
  useEffect(() => {
    if (selectedId) {
      hadSelection.current = true;
      return;
    }
    if (!hadSelection.current) return;
    hadSelection.current = false;
    cameraRef.current?.setCamera({
      pitch: 0,
      padding: ZERO_PADDING,
      animationMode: cameraMode(reduced) === 'none' ? 'none' : 'easeTo',
      animationDuration: FLY_CLUSTER_MS,
    });
  }, [selectedId, reduced]);

  // The tapped pin flies to the clear part of the map, above its card
  const focusPin = async (pin: PinFeature) => {
    try {
      const current = await mapRef.current?.getZoom();
      cameraRef.current?.setCamera({
        centerCoordinate: pin.geometry.coordinates,
        zoomLevel: selectZoom(current),
        padding: selectionPadding(insets.top),
        pitch: SELECT_PITCH,
        animationMode: cameraMode(reduced),
        animationDuration: FLY_SELECT_MS,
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
        styleURL={MAP_STYLE_URL}
        // Street names in Arabic (delete this line to roll back)
        localizeLabels={{ locale: 'ar' }}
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

        {/* Under the street labels; grows with the zoom (height 0 at 14.5) */}
        <FillExtrusionLayer
          id="buildings-3d"
          sourceID="composite"
          sourceLayerID="building"
          belowLayerID="road-label"
          minZoomLevel={BUILDINGS_MIN_ZOOM}
          maxZoomLevel={24}
          filter={['==', ['get', 'extrude'], 'true']}
          style={{
            fillExtrusionColor: '#E2E8F0',
            fillExtrusionOpacity: 0.75,
            fillExtrusionHeight: [
              'interpolate',
              ['linear'],
              ['zoom'],
              BUILDINGS_MIN_ZOOM,
              0,
              BUILDINGS_MIN_ZOOM + 0.7,
              ['get', 'height'],
            ],
            fillExtrusionBase: [
              'interpolate',
              ['linear'],
              ['zoom'],
              BUILDINGS_MIN_ZOOM,
              0,
              BUILDINGS_MIN_ZOOM + 0.7,
              ['get', 'min_height'],
            ],
          }}
        />

        {isMapReady && <MapLayers ref={sourceRef} geoJSON={geoJSON} />}

        {clusters.map((cluster, index) => (
          <MarkerView
            key={`c${cluster.properties.cluster_id}`}
            coordinate={cluster.geometry.coordinates}
            anchor={{ x: 0.5, y: 0.5 }}
            allowOverlap
          >
            <AnimatedPin selected={false} index={index}>
              <ClusterPin
                testID="map-cluster"
                count={cluster.properties.point_count}
                companies={companies}
                onPress={() => void openCluster(cluster)}
              />
            </AnimatedPin>
          </MarkerView>
        ))}

        {pins.map((pin, index) => {
          const p = pin.properties;
          const selected = p.id === selectedId;
          const press = () => {
            onMarkerPress(pin);
            void focusPin(pin);
          };
          const priceType = p.type === 'sell' || p.type === 'rent';
          return (
            <MarkerView
              key={p.id}
              coordinate={pin.geometry.coordinates}
              // A price pin hangs from its stem's top; the others are centred
              anchor={priceType ? { x: 0.5, y: 0 } : { x: 0.5, y: 0.5 }}
              allowOverlap
              isSelected={selected}
            >
              <AnimatedPin selected={selected} index={index} anchorTop={priceType}>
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
              </AnimatedPin>
            </MarkerView>
          );
        })}
      </MapView>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: '#F8FAFC' }, coverStyle]}
      />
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
