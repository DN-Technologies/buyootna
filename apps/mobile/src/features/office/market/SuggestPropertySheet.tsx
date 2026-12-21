import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetFooter,
  type BottomSheetFooterProps,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckboxOffIcon, CheckboxOnIcon } from '@/assets/icons/company-add';
import { type ChatParticipant,chatService } from '@/shared/api/chat.service';
import Avatar from '@/shared/components/ui/Avatar';
import { useDebounce } from '@/shared/hooks/device/useDebounce';
import { t } from '@/shared/i18n';
import { useChatStore } from '@/shared/store/useChatStore';
import { showAlert } from '@/shared/utils/alert';
import {
  getArabicCategoryLabel,
  getArabicTypeLabel,
} from '@/shared/utils/helpers/property';
import { INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';
import type { PropertyDto } from '@/types/feed';

const CLOSE_ICON = require('@/assets/icons/services/close.svg');
const SEARCH_ICON = require('@/assets/icons/office-market/search.svg');

// The office's clients: the people it has chats with (one row each)
const CONTACTS_LIMIT = 50;

interface Contact {
  conversationId: string;
  person: ChatParticipant;
}

/** One row per person, their latest chat; never someone it can't write to. */
export function contactsOf(
  conversations: { id: string; otherUser: ChatParticipant }[],
): Contact[] {
  const seen = new Set<string>();
  const out: Contact[] = [];
  for (const conversation of conversations) {
    const person = conversation.otherUser;
    if (!person || seen.has(person.id) || person.isAvailable === false) {
      continue;
    }
    seen.add(person.id);
    out.push({ conversationId: conversation.id, person });
  }
  return out;
}

interface SuggestPropertySheetProps {
  // The ad being suggested; null while the sheet is closed
  property: PropertyDto | null;
  onDone: () => void;
}

/**
 * «اقترح العقار لعميل» (Figma 4494:150036, over عقارات السوق 4494:147697):
 * the office ticks one or more of its clients and the ad is sent to each
 * as a property card in their chat.
 */
const SuggestPropertySheet = forwardRef<
  BottomSheetModal,
  SuggestPropertySheetProps
>(({ property, onDone }, ref) => {
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['75%'], []);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const q = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['suggestPropertyContacts', q],
    queryFn: async () =>
      contactsOf((await chatService.getConversations(1, CONTACTS_LIMIT, q)).data),
    enabled: !!property,
  });
  const contacts = data ?? [];

  const reset = () => {
    setSearch('');
    setSelected([]);
  };
  const close = useCallback(
    () => (ref as { current: BottomSheetModal | null })?.current?.dismiss(),
    [ref],
  );

  const toggle = (conversationId: string) =>
    setSelected((prev) =>
      prev.includes(conversationId)
        ? prev.filter((id) => id !== conversationId)
        : [...prev, conversationId],
    );

  const suggest = useCallback(() => {
    if (!property || selected.length === 0) return;
    const title = `${property.categoryLabel || getArabicCategoryLabel(property.type)} ${getArabicTypeLabel(property.listingType)}`.trim();
    const send = useChatStore.getState().sendMessage;
    const failed = selected.filter(
      (conversationId) =>
        !send(conversationId, {
          type: 'PROPERTY',
          propertyId: property.id,
          property: {
            id: property.id,
            imageUrl: property.images?.[0] ?? '',
            price: property.price,
            title,
            type: property.listingType ?? '',
            location: property.location,
          },
        }),
    ).length;
    if (failed > 0) {
      showAlert(t('common.error'), t('officeApp.market.sendFailed'));
      return;
    }
    (ref as { current: BottomSheetModal | null })?.current?.dismiss();
    showAlert(
      t('officeApp.market.suggested'),
      selected.length === 1
        ? t('officeApp.market.sentInChat')
        : t('officeApp.market.sentTo', { n: selected.length }),
    );
  }, [property, selected, ref]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.5}
      />
    ),
    [],
  );

  // «اقتراح العقار» on the right, «إلغاء» on the left
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <View
          className="flex-row bg-white px-4 pt-4"
          style={{ gap: 8, paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <TouchableOpacity
            testID="suggest-property-send"
            accessibilityRole="button"
            accessibilityState={{ disabled: selected.length === 0 }}
            disabled={selected.length === 0}
            activeOpacity={0.8}
            onPress={suggest}
            className={`h-11 flex-1 items-center justify-center rounded-[24px] border px-5 ${
              selected.length === 0
                ? 'border-[#A6A6A6] bg-[#A6A6A6]'
                : 'border-[#15304D] bg-[#15304D]'
            }`}
          >
            <Text className="font-cairo-semibold text-[14px] leading-[21px] text-white">
              {t('officeApp.market.suggestTitle')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="suggest-property-cancel"
            accessibilityRole="button"
            activeOpacity={0.8}
            onPress={close}
            className="h-11 flex-1 items-center justify-center rounded-[24px] border border-[#E2E8F0] px-5"
          >
            <Text className="font-cairo-semibold text-[14px] leading-[21px] text-[#111111]">
              {t('common.cancel')}
            </Text>
          </TouchableOpacity>
        </View>
      </BottomSheetFooter>
    ),
    [insets.bottom, selected.length, suggest, close],
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enableOverDrag={false}
      topInset={insets.top}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      handleIndicatorStyle={{ backgroundColor: '#000000', width: 45, height: 5 }}
      backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      onDismiss={() => {
        reset();
        onDone();
      }}
    >
      {/* The title on the right, × on the left */}
      <View className="flex-row items-center px-4 py-1.5" style={{ gap: 8 }}>
        <Text
          className="flex-1 font-cairo-semibold text-[18px] leading-[23px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('officeApp.market.suggestToClient')}
        </Text>
        <TouchableOpacity
          testID="suggest-property-close"
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={close}
          className="h-8 w-8 items-center justify-center"
        >
          <Image source={CLOSE_ICON} style={{ width: 20, height: 20 }} />
        </TouchableOpacity>
      </View>

      <View className="mt-1 px-4">
        <View className="h-[42px] flex-row items-center rounded-[64px] bg-[#F9FAFE] px-3" style={{ gap: 6 }}>
          <Image source={SEARCH_ICON} style={{ width: 24, height: 24 }} />
          <BottomSheetTextInput
            testID="suggest-property-search"
            value={search}
            onChangeText={setSearch}
            placeholder={t('officeApp.market.searchClient')}
            placeholderTextColor="#989898"
            className="flex-1 font-cairo text-[13px] text-[#111111]"
            style={INPUT_DIR}
          />
        </View>
      </View>

      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 100 + insets.bottom,
          gap: 12,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {isLoading ? (
          <ActivityIndicator className="mt-6" color="#15304D" />
        ) : contacts.length === 0 ? (
          <Text
            testID="suggest-property-empty"
            className="mt-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
          >
            {q.trim()
              ? t('officeApp.noResults')
              : t('officeApp.market.noChats')}
          </Text>
        ) : (
          contacts.map(({ conversationId, person }) => {
            const isOn = selected.includes(conversationId);
            return (
              <TouchableOpacity
                key={conversationId}
                testID={`suggest-property-contact-${person.id}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                activeOpacity={0.7}
                onPress={() => toggle(conversationId)}
                className="flex-row items-center"
                style={{ gap: 12 }}
              >
                {/* The photo on the right, the name, the box on the left */}
                <View className="flex-1 flex-row items-center" style={{ gap: 8 }}>
                  <View className="h-10 w-10 overflow-hidden rounded-full">
                    <Avatar uri={person.avatarUrl} name={person.name} />
                  </View>
                  <Text
                    numberOfLines={1}
                    className="shrink font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {person.name}
                  </Text>
                </View>
                {isOn ? (
                  <CheckboxOnIcon size={20} />
                ) : (
                  <CheckboxOffIcon size={20} />
                )}
              </TouchableOpacity>
            );
          })
        )}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

SuggestPropertySheet.displayName = 'SuggestPropertySheet';
export default SuggestPropertySheet;
