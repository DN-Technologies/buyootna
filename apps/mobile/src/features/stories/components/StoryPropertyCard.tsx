import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { CLOSED_LABEL } from '@/features/business-stories/closing/strings';
import { percentOff,PRICE_DROP_TEXT } from '@/features/business-stories/priceDrop/strings';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { formatNumber } from '@/shared/utils/formatNumber';
import {
  getArabicCategoryLabel,
  getArabicTypeLabel,
} from '@/shared/utils/helpers/property';
import { FORWARD_CHEVRON } from '@/shared/utils/rtlText';

import type { StoryPropertyLink } from '../types';
import { STORY_GLASS } from './composer/storyGlass';

/**
 * Business Stories B1: the story's listing as a card (photo, what and
 * where, price, size and rooms), read live from the listing. Tapping it
 * opens the listing. Shown instead of the «عرض الإعلان» pill while the
 * `business-stories` flag is on. A listing no longer on the market (B6)
 * shows «تم البيع» / «تم التأجير» / «غير متاح» for its price and opens nothing.
 */
export default function StoryPropertyCard({
  property,
  onOpen,
}: {
  property: StoryPropertyLink;
  onOpen: (propertyId: string) => void;
}) {
  const title = [
    getArabicCategoryLabel(property.category),
    getArabicTypeLabel(property.type),
  ]
    .filter(Boolean)
    .join(' ');
  const facts = storyCardFacts(property);
  const { closed, oldPrice, price } = property;
  // B5 «تخفيض السعر»
  const off = oldPrice && price && oldPrice > price ? percentOff(oldPrice, price) : 0;
  const hasPrice = typeof property.price === 'number' && property.price > 0;

  return (
    <TouchableOpacity
      testID="story-property-card"
      onPress={() => onOpen(property.id)}
      disabled={!!closed}
      activeOpacity={0.85}
      accessibilityRole={closed ? undefined : 'button'}
      accessibilityLabel={
        closed
          ? `${CLOSED_LABEL[closed]}: ${title}، ${property.location}`
          : `عرض الإعلان: ${title}، ${property.location}`
      }
      className="flex-row items-center gap-3 rounded-2xl p-2"
      style={STORY_GLASS}
    >
      {property.coverUrl ? (
        <SafeImage
          source={{ uri: property.coverUrl }}
          style={{ width: 64, height: 64, borderRadius: 12 }}
          contentFit="cover"
        />
      ) : (
        <View className="size-16 items-center justify-center rounded-xl bg-white/15">
          <Feather name="home" size={22} color="#FFFFFF" />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-left font-cairo-semibold text-[14px] leading-[20px] text-white"
        >
          {title}
          {property.location ? ` · ${property.location}` : ''}
        </Text>
        {closed ? (
          <View
            testID="story-property-closed"
            className={`mt-1 self-start rounded-full px-3 py-0.5 ${
              closed === 'UNAVAILABLE' ? 'bg-white/20' : 'bg-[#9C1E28]'
            }`}
          >
            <Text className="font-cairo-bold text-[13px] leading-[20px] text-white">
              {CLOSED_LABEL[closed]}
            </Text>
          </View>
        ) : hasPrice ? (
          <View className="flex-row flex-wrap items-center gap-x-2">
            <Text
              testID="story-property-price"
              className="text-left font-cairo-bold text-[16px] leading-[24px] text-white"
            >
              {formatNumber(property.price as number)} د.ك
            </Text>
            {off > 0 && (
              <>
                <Text
                  testID="story-property-old-price"
                  accessibilityLabel={`السعر السابق ${formatNumber(oldPrice as number)} د.ك`}
                  className="font-cairo text-[13px] leading-[20px] text-white/70 line-through"
                >
                  {formatNumber(oldPrice as number)}
                </Text>
                <View
                  testID="story-property-off"
                  accessibilityLabel={PRICE_DROP_TEXT.chip(off)}
                  className="rounded-full bg-[#9C1E28] px-2"
                >
                  <Text
                    className="font-cairo-bold text-[12px] leading-[20px] text-white"
                    style={{ writingDirection: 'ltr' }}
                  >
                    -{off}%
                  </Text>
                </View>
              </>
            )}
          </View>
        ) : (
          <Text className="text-left font-cairo-medium text-[13px] leading-[22px] text-white/80">
            السعر غير معلن
          </Text>
        )}
        {facts.length > 0 && (
          <Text
            testID="story-property-facts"
            numberOfLines={1}
            className="text-left font-cairo text-[12px] leading-[18px] text-white/80"
          >
            {facts.join(' · ')}
          </Text>
        )}
      </View>
      {!closed && <Feather name={FORWARD_CHEVRON} size={20} color="#FFFFFF" />}
    </TouchableOpacity>
  );
}

/** Whether the server sent the card's fields (flag on for this account). */
export function hasStoryCard(p: StoryPropertyLink): boolean {
  return 'price' in p || !!p.closed;
}

/** «120 م² · 3 غرف · 2 حمامات», only what the listing has (Western digits). */
export function storyCardFacts(p: StoryPropertyLink): string[] {
  const facts: string[] = [];
  if (typeof p.areaSize === 'number' && p.areaSize > 0) {
    facts.push(`${formatNumber(Math.round(p.areaSize))} م²`);
  }
  if (typeof p.beds === 'number' && p.beds > 0) {
    facts.push(`${formatNumber(p.beds)} ${p.beds === 1 ? 'غرفة' : 'غرف'}`);
  }
  if (typeof p.baths === 'number' && p.baths > 0) {
    facts.push(`${formatNumber(p.baths)} ${p.baths === 1 ? 'حمام' : 'حمامات'}`);
  }
  return facts;
}
