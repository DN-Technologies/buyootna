import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import type { ListingStateData } from '@/shared/store/useListingStore';
import { categoryDetailEntries } from '@/shared/utils/categoryDetails';
import { getCategoryFields } from '@/shared/utils/data/propertyCategories';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface PreviewEntry {
  label: string;
  value: string | number;
}

const PreviewItem = ({ label, value }: PreviewEntry) => (
  <View className="flex-1 items-start" style={{ gap: 4 }}>
    <Text className="font-cairo-medium text-xs text-[#979797]">{label}</Text>
    <Text
      className="font-cairo-bold text-sm text-[#15304D]"
      style={TEXT_DIR}
    >
      {value === '' ? '-' : value}
    </Text>
  </View>
);

const LISTING_TYPE_LABELS = { sell: t('property.dealTab.sale'), rent: t('editListing.rent'), exchange: t('property.dealTab.exchange') };

/** The two-per-row facts of the ad; a field the category lacks is left out. */
function pairedEntries(draft: ListingStateData): PreviewEntry[] {
  const fields = getCategoryFields(draft.propertyCategory?.id);
  const entries: PreviewEntry[] = [
    { label: t('activity.alerts.category'), value: draft.propertyCategory?.label ?? '' },
    { label: t('bstories.matching.criterionLabel.areaSize'), value: draft.areaSize ? t('stories.card.area', { n: draft.areaSize }) : '' },
  ];

  if (draft.listingType === 'exchange') {
    entries.push(
      { label: t('bstories.matching.criterionLabel.years'), value: draft.requestYear },
      { label: t('discover.filter.requiredYear'), value: draft.requiredYear },
    );
  } else {
    if (fields.propertyAge) {
      entries.push({
        label: t('sharedUi.listing.age'),
        value: draft.propertyAge ? t('sharedUi.listing.ageYears', { n: draft.propertyAge }) : '',
      });
    }
    entries.push({ label: t('sharedUi.listing.paciNumber'), value: draft.automatedNumber });
  }

  if (fields.baths) entries.push({ label: t('sharedUi.listing.baths'), value: draft.baths });
  if (fields.rooms) entries.push({ label: t('bstories.segments.fieldLabel.rooms'), value: draft.rooms });
  if (fields.floors) entries.push({ label: t('sharedUi.listing.floors'), value: draft.floors });
  // What the category adds (requirements doc)
  entries.push(
    ...categoryDetailEntries(fields, {
      ...draft,
      allocationStatus: draft.allocationState,
    }),
  );
  // مدخول العقار of a building on a rent / exchange ad (a sale's is below)
  if (fields.apartments && draft.listingType !== 'sell' && draft.propertyIncome) {
    entries.push({ label: t('activity.favorites.income'), value: t('common.amountKwd', { amount: draft.propertyIncome }) });
  }

  entries.push({ label: t('activity.alerts.amenities'), value: draft.features?.join('، ') ?? '' });
  if (draft.showPhone) {
    entries.push({ label: t('officeApp.phone'), value: draft.phoneNumber });
  }
  if (draft.showWhatsapp) {
    entries.push({ label: t('more.contact.whatsappNumber'), value: draft.whatsappNumber });
  }

  const isRent = draft.listingType === 'rent';
  const price = isRent ? draft.monthlyRent : draft.price;
  if (draft.showPrice && price) {
    entries.push({
      label: isRent ? t('discover.addListing.monthlyRent') : t('bstories.details.topics.price'),
      value: t('common.amountKwd', { amount: price }),
    });
  }
  if (draft.listingType === 'sell' && draft.showIncome && draft.propertyIncome) {
    entries.push({
      label: t('activity.favorites.income'),
      value: t('common.amountKwd', { amount: draft.propertyIncome }),
    });
  }
  return entries;
}

/** The full-width text blocks under the paired facts. */
function wideEntries(draft: ListingStateData): PreviewEntry[] {
  const fields = getCategoryFields(draft.propertyCategory?.id);
  const entries: PreviewEntry[] = [
    {
      label: t('bstories.details.topics.location'),
      value:
        draft.mapLocationLabel ||
        [draft.governorate?.label, draft.area?.label]
          .filter(Boolean)
          .join(' - '),
    },
  ];
  if (draft.listingType === 'rent') {
    if (draft.additionalExpenses) {
      entries.push({
        label: t('discover.addListing.extraCosts'),
        value: draft.additionalExpenses,
      });
    }
    if (draft.rentConditions) {
      entries.push({ label: t('discover.addListing.rentTerms'), value: draft.rentConditions });
    }
  }
  // Land shows its حالة التخصيص with the category's facts above
  if (
    draft.listingType === 'exchange' &&
    draft.allocationState &&
    !fields.landUse
  ) {
    entries.push({ label: t('property.allocationStatus'), value: draft.allocationState });
  }
  entries.push(
    { label: t('discover.addListing.details'), value: draft.adDetails || t('sharedUi.listing.noDetails') },
    {
      label: t('sharedUi.listing.adType'),
      value: draft.adLevel === 'premium' ? t('sharedUi.listing.featuredAd') : t('sharedUi.listing.regularAd'),
    },
  );
  return entries;
}

interface PreviewDetailsCardProps {
  draftData: ListingStateData;
}

export default function PreviewDetailsCard({
  draftData,
}: PreviewDetailsCardProps) {
  const paired = pairedEntries(draftData);
  const rows: PreviewEntry[][] = [];
  for (let i = 0; i < paired.length; i += 2) rows.push(paired.slice(i, i + 2));

  return (
    <View className="mb-5 w-full" style={{ gap: 20 }}>
      <View className="flex-row">
        <PreviewItem
          label={t('sharedUi.listing.adType')}
          value={LISTING_TYPE_LABELS[draftData.listingType]}
        />
      </View>

      {rows.map((row) => (
        <View key={row[0].label} className="flex-row" style={{ gap: 16 }}>
          {row.map((entry) => (
            <PreviewItem key={entry.label} {...entry} />
          ))}
          {/* Keep a lone last fact in its own half */}
          {row.length === 1 && <View className="flex-1" />}
        </View>
      ))}

      {wideEntries(draftData).map((entry) => (
        <View key={entry.label} className="flex-row">
          <PreviewItem {...entry} />
        </View>
      ))}
    </View>
  );
}
