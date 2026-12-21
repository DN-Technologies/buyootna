import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import {
  EMPTY_FILTERS_BY_TAB,
  EMPTY_HOME_FILTERS,
  type HomeFilters,
  type HomeFiltersByTab,
  type HomeFilterTab,
  toPropertyFilterParams,
} from '@/features/individual/components/home/filter/homeFilter';
import HomeFilterSheet from '@/features/individual/components/home/filter/HomeFilterSheet';
import AddPropertyFAB from '@/features/individual/components/map/AddPropertyFAB';
import DiscoveryMap, { MapBounds } from '@/features/individual/components/map/DiscoveryMap';
import { EmptySearchSheet } from '@/features/individual/components/map/EmptySearchSheet';
import {
  CompanyPreviewCard,
  PropertyPreviewCard,
} from '@/features/individual/components/map/FloatingPreviewCards';
import MapCardPresence from '@/features/individual/components/map/MapCardPresence';
import MapOverlayUI from '@/features/individual/components/map/MapOverlayUI';
import {
  boundsToParams,
  MapDiscoverResponse,
  type MapPinType,
  mapService,
} from '@/features/individual/services/map.service';
import { countMapFilters } from '@/features/individual/utils/mapFilters';
import type { MapFeatureProperties } from '@/features/individual/utils/mockGeoJSON';
import PlusActionsSheet from '@/shared/components/add-listing/PlusActionsSheet';
import QuotaExhaustedSheet from '@/shared/components/add-listing/QuotaExhaustedSheet';
import AuthGuardSheet from '@/shared/components/auth/AuthGuardSheet';
import { useDebounce } from '@/shared/hooks/device/useDebounce';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { presentSheet } from '@/shared/utils/presentSheet';

type PinFeature = GeoJSON.Feature<GeoJSON.Point, MapFeatureProperties>;
type PropertyTab = Exclude<HomeFilterTab, 'offices'>;

const EMPTY_GEOJSON: MapDiscoverResponse = { type: 'FeatureCollection', features: [] };

// The map's tabs and the filter sheet's (شركات has none)
const CATEGORY_TO_FILTER_TAB: Record<MapPinType, PropertyTab | undefined> = {
  sell: 'sale',
  rent: 'rent',
  exchange: 'exchange',
  company: undefined,
};

export default function MapDashboardScreen() {
  const token = useAuthStore((state) => state.token);
  const [currentBounds, setCurrentBounds] = useState<MapBounds | null>(null);
  const [activeCategory, setActiveCategory] = useState<MapPinType>('sell');
  // The chips' place, shared by every tab (and the sheet's المحافظة/المنطقة)
  const [location, setLocation] = useState({ governorateId: '', areaId: '' });
  // The rest of each tab's filters, from the filter sheet
  const [filters, setFilters] = useState<HomeFiltersByTab>(EMPTY_FILTERS_BY_TAB);
  const [selected, setSelected] = useState<PinFeature | null>(null);

  const filterSheetRef = useRef<BottomSheetModal>(null);
  const plusSheetRef = useRef<BottomSheetModal>(null);
  const quotaSheetRef = useRef<BottomSheetModal>(null);
  const authSheetRef = useRef<BottomSheetModal>(null);

  const debouncedBounds = useDebounce(currentBounds, 400);
  const filterTab = CATEGORY_TO_FILTER_TAB[activeCategory];
  const tabFilters: HomeFilters = useMemo(
    () => ({ ...(filterTab ? filters[filterTab] : EMPTY_HOME_FILTERS), ...location }),
    [filterTab, filters, location],
  );
  // What the sheet opens with: each tab's filters at the chips' place
  const sheetApplied = useMemo<HomeFiltersByTab>(
    () => ({
      sale: { ...filters.sale, ...location },
      rent: { ...filters.rent, ...location },
      exchange: { ...filters.exchange, ...location },
      offices: { ...filters.offices, ...location },
    }),
    [filters, location],
  );

  const handleBoundsChanged = useCallback((bounds: MapBounds) => {
    setCurrentBounds(bounds);
  }, []);

  const handleCategoryChange = (category: MapPinType) => {
    setActiveCategory(category);
    setSelected(null);
  };

  const showAll = () => {
    setLocation({ governorateId: '', areaId: '' });
    setFilters(EMPTY_FILTERS_BY_TAB);
    setSelected(null);
  };

  const openFilters = () => presentSheet(filterSheetRef);

  const filterParams = filterTab ? toPropertyFilterParams(filterTab, tabFilters) : {};
  const companyParams = {
    ...(location.governorateId ? { governorateId: location.governorateId } : {}),
    ...(location.areaId ? { areaId: location.areaId } : {}),
  };

  const {
    data: geoJSON = EMPTY_GEOJSON,
    isFetching: isLoading,
    isFetched: hasFetched,
  } = useQuery<MapDiscoverResponse>({
    queryKey: ['mapDiscover', debouncedBounds, activeCategory, filterTab ? filterParams : companyParams],
    queryFn: async () => {
      try {
        return await mapService.discover({
          ...boundsToParams(debouncedBounds!),
          type: activeCategory,
          ...(filterTab ? filterParams : companyParams),
        });
      } catch (error) {
        console.warn('Failed to fetch map data:', error);
        return EMPTY_GEOJSON;
      }
    },
    enabled: !!debouncedBounds,
  });

  const openAdd = () => presentSheet(token ? plusSheetRef : authSheetRef);

  const showEmpty = hasFetched && !isLoading && geoJSON.features.length === 0 && !selected;
  // The card stays drawn while it slides out after a tap on the map
  const lastSelected = useRef<PinFeature | null>(null);
  if (selected) lastSelected.current = selected;
  const cardFeature = selected ?? lastSelected.current;
  const cardType = cardFeature?.properties.type;

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <DiscoveryMap
        geoJSON={geoJSON}
        onBoundsChanged={handleBoundsChanged}
        selectedId={selected?.properties.id ?? null}
        onMarkerPress={setSelected}
        onMapPress={() => setSelected(null)}
        companies={activeCategory === 'company'}
      />

      <MapOverlayUI
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        governorateId={location.governorateId}
        areaId={location.areaId}
        onGovernorateChange={(governorateId) => {
          setLocation({ governorateId, areaId: '' });
          setSelected(null);
        }}
        onAreaChange={(areaId) => {
          setLocation((l) => ({ ...l, areaId }));
          setSelected(null);
        }}
        onOpenFilters={filterTab ? openFilters : undefined}
        activeFilters={countMapFilters(filterTab, tabFilters)}
      />

      {/* RTL: «right» is the screen's left, where the design has it */}
      {!selected && !showEmpty ? <AddPropertyFAB onPress={openAdd} /> : null}

      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-[30px] z-20">
        <MapCardPresence
          visible={!!selected}
          contentKey={selected?.properties.id}
          testID="map-card-presence"
        >
          {cardFeature ? (
            cardType === 'company' ? (
              <CompanyPreviewCard companyId={cardFeature.properties.id} />
            ) : (
              <PropertyPreviewCard propertyId={cardFeature.properties.id} />
            )
          ) : null}
        </MapCardPresence>
        <MapCardPresence visible={showEmpty} testID="map-empty-presence">
          <EmptySearchSheet
            activeCategory={activeCategory}
            onModifyFilters={filterTab ? openFilters : showAll}
            onShowAll={showAll}
          />
        </MapCardPresence>
      </View>

      <HomeFilterSheet
        ref={filterSheetRef}
        initialTab={filterTab ?? 'sale'}
        applied={sheetApplied}
        tabs={['sale', 'rent', 'exchange']}
        onApply={(tab, value) => {
          const { governorateId, areaId, ...rest } = value;
          setFilters((prev) => ({ ...prev, [tab]: { ...EMPTY_HOME_FILTERS, ...rest } }));
          setLocation({ governorateId, areaId });
          setSelected(null);
          // The sheet's tab becomes the map's
          const category = (Object.keys(CATEGORY_TO_FILTER_TAB) as MapPinType[]).find(
            (c) => CATEGORY_TO_FILTER_TAB[c] === tab,
          );
          if (category) setActiveCategory(category);
        }}
        onReset={(tab) => {
          setFilters((prev) => ({ ...prev, [tab]: EMPTY_HOME_FILTERS }));
          setLocation({ governorateId: '', areaId: '' });
        }}
      />
      <PlusActionsSheet ref={plusSheetRef} onQuotaExhausted={() => presentSheet(quotaSheetRef)} />
      <QuotaExhaustedSheet ref={quotaSheetRef} onBrowsePackages={() => router.push('/plans')} />
      <AuthGuardSheet ref={authSheetRef} />
    </View>
  );
}
