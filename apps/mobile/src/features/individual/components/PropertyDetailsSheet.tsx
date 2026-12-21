import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { forwardRef, useCallback, useMemo } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PropertyAdditionalDetails from '@/features/individual/components/property-details-sheet/PropertyAdditionalDetails';
import PropertyContactActionsBar from '@/features/individual/components/property-details-sheet/PropertyContactActionsBar';
import PropertyDescriptionSection from '@/features/individual/components/property-details-sheet/PropertyDescriptionSection';
import PropertyDetailsSheetHeader from '@/features/individual/components/property-details-sheet/PropertyDetailsSheetHeader';
import PropertyImageCarousel from '@/features/individual/components/property-details-sheet/PropertyImageCarousel';
import PropertyPriceViewsRow from '@/features/individual/components/property-details-sheet/PropertyPriceViewsRow';
import PropertySpecsRow from '@/features/individual/components/property-details-sheet/PropertySpecsRow';
import { usePropertyContactActions } from '@/features/individual/components/property-details-sheet/usePropertyContactActions';
import { formatDetails } from '@/shared/components/map/picker/addressParsing';
import ListerProfileSnippet from '@/shared/components/property/ListerProfileSnippet';
import { hostProfileRoute } from '@/shared/hooks/properties/usePropertyActions';
import { t } from '@/shared/i18n';
import { asIdentityType } from '@/shared/utils/defaultProfileImages';
import {
  getArabicCategoryLabel,
  getArabicTypeLabel,
  publishedDate,
} from '@/shared/utils/helpers/property';
import { PropertyDetailsDto } from '@/types/property';

interface PropertyDetailsSheetProps {
  property: PropertyDetailsDto | null;
  // Showing a preview from the feed card while the full details load
  isLoadingDetails?: boolean;
  isFavorited?: boolean;
  onViewProperty?: () => void;
  onFavorite?: () => void;
  onShare?: () => void;
  onClose?: () => void;
  onWhatsAppPress?: () => void;
  onCallPress?: () => void;
  onChatPress?: () => void;
}

const PropertyDetailsSheet = forwardRef<
  BottomSheetModal,
  PropertyDetailsSheetProps
>(
  (
    {
      property,
      isLoadingDetails = false,
      isFavorited = false,
      onViewProperty,
      onFavorite,
      onShare,
      onClose,
      onWhatsAppPress,
      onCallPress,
      onChatPress,
    },
    ref,
  ) => {
    const snapPoints = useMemo(() => ['85%'], []);
    const insets = useSafeAreaInsets();

    const { canWhatsApp, canCall, handleWhatsApp, handleCall, handleChat } =
      usePropertyContactActions({
        property,
        onClose,
        onWhatsAppPress,
        onCallPress,
        onChatPress,
      });

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      [],
    );

    const displayTitle = property
      ? `${getArabicCategoryLabel(property.category)} ${getArabicTypeLabel(property.type)}`
      : t('discover.property.details');

    const displayImages: (string | number)[] =
      property?.images && property.images.length > 0
        ? property.images
        : [require('@/assets/images/no-image.png')];

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        snapPoints={snapPoints}
        // A fixed 85% sheet whose body scrolls. Sized to its content (v5's
        // default), with the scroll view inside a BottomSheetView, the sheet
        // measured the whole ad: the scroll view was as tall as its content,
        // so it never scrolled and a long description and «عرض العقار» were
        // cut off below the sheet (QA)
        enableDynamicSizing={false}
        // A horizontal swipe on the photo carousel must not drag the sheet
        activeOffsetY={[-12, 12]}
        failOffsetX={[-12, 12]}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={{ backgroundColor: '#CBD5E1', width: 40 }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <View className="flex-1">
          <PropertyDetailsSheetHeader
            title={displayTitle}
            showActions={Boolean(property)}
            isFavorited={isFavorited}
            onFavorite={onFavorite}
            onShare={onShare}
            onClose={onClose}
          />

          {!property ? (
            <View className="flex-1 items-center justify-center py-10">
              <ActivityIndicator size="large" color="#15304D" />
              <Text className="mt-4 font-cairo text-sm text-[#6B6A6A]">
                {t('discover.property.loading')}
              </Text>
            </View>
          ) : (
            <BottomSheetScrollView
              showsVerticalScrollIndicator={false}
              // Clear of the home indicator (SafeBottomSheetView's spacer did
              // this, outside the scroll)
              contentContainerStyle={{ paddingBottom: 50 + insets.bottom }}
            >
              <View className="p-5">
                <PropertyImageCarousel
                  images={displayImages}
                  isFeatured={property.isFeatured}
                />

                <PropertyPriceViewsRow
                  price={property.price}
                  createdAt={publishedDate(property) ?? property.createdAt}
                  views={property.views}
                />

                <PropertySpecsRow
                  areaSize={property.areaSize}
                  area={property.area}
                  floors={property.floors}
                  beds={property.beds}
                  baths={property.baths}
                />

                <PropertyAdditionalDetails
                  location={property.location}
                  addressLine={formatDetails(property.addressDetails)}
                  propertyIncome={property.propertyIncome}
                  licenseNumber={property.licenseNumber}
                />

                {isLoadingDetails ? (
                  <ActivityIndicator
                    color="#15304D"
                    className="my-4"
                    accessibilityLabel={t('discover.property.loadingLabel')}
                  />
                ) : (
                  <PropertyDescriptionSection
                    description={property.description}
                  />
                )}

                <PropertyContactActionsBar
                  onCall={canCall ? handleCall : undefined}
                  onWhatsApp={canWhatsApp ? handleWhatsApp : undefined}
                  onChat={handleChat}
                />

                {/* The publisher, under call and chat (owner), as on the
                    ad's page; a tap opens their profile */}
                {property.host?.id ? (
                  // The same space below as the call/chat bar's
                  <View className="mb-5">
                  <ListerProfileSnippet
                    name={property.host.name || t('discover.property.user')}
                    joinedDate={property.host.joinedDate ?? ''}
                    rating={property.host.rating ?? 0}
                    reviewsCount={property.host.reviewsCount}
                    type={asIdentityType(property.host.role)}
                    avatarUrl={property.host.avatarUrl ?? ''}
                    isVerified={property.host.isVerified}
                    onPress={() => {
                      const route = hostProfileRoute(property.host);
                      if (!route) return;
                      onClose?.();
                      router.push(route as never);
                    }}
                  />
                  </View>
                ) : null}

                {/* View Property CTA Button */}
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={onViewProperty}
                  className="h-12 w-full items-center justify-center rounded-full bg-[#15304D]"
                >
                  <Text className="font-cairo-semibold text-sm leading-[22px] text-white">
                    {t('discover.property.view')}
                  </Text>
                </TouchableOpacity>
              </View>
            </BottomSheetScrollView>
          )}
        </View>
      </BottomSheetModal>
    );
  },
);

PropertyDetailsSheet.displayName = 'PropertyDetailsSheet';

export default PropertyDetailsSheet;
