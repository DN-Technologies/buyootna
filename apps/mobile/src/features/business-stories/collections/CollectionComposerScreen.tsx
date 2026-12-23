import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { userService } from '@/shared/api/user.service';
import RadioSelectionSheet from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

import { audienceBody, audienceLabel, EVERYONE, type StoryAudienceChoice } from '../audience/audience';
import AudienceSheet from '../audience/AudienceSheet';
import { CAMPAIGNS_KEY } from '../campaigns/useCampaigns';
import { useCampaignStory } from '../campaigns/useCampaignStory';
import {
  type CollectionPhoto,
  listingPhoto,
  pickedPhoto,
  publishCollection,
  sizeLabel,
  totalBytes,
} from './collectionUpload';
import { COLLECTIONS_KEY } from './useCollections';

const MAX = 10;
const MIN = 2;

type PhotoState = CollectionPhoto | 'loading' | 'failed';

/**
 * Business Stories F5 «مجموعة قصص»: the business picks 2–10 of its active
 * listings; each becomes a story, in the order picked, with the listing's
 * photo (or one picked instead), sharing one audience and campaign. The
 * total upload size shows first; publishing sends them all and the server
 * publishes all of them or none.
 */
export default function CollectionComposerScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const identityId = useAuthStore((s) => s.activeIdentity?.id ?? '');
  const listings = useQuery({
    queryKey: ['stories', identityId, 'my-listings'],
    queryFn: () => userService.getUserProperties(identityId),
    enabled: !!identityId,
  });
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [photos, setPhotos] = useState<Record<string, PhotoState>>({});
  const [audience, setAudience] = useState<StoryAudienceChoice>(EVERYONE);
  const [progress, setProgress] = useState<number | null>(null);
  const audienceSheet = useRef<BottomSheetModal>(null);
  const campaignSheet = useRef<BottomSheetModal>(null);
  const campaign = useCampaignStory({ enabled: true, audience, setAudience });

  // The default photo is the listing's own: listings without one aren't offered
  const active = (listings.data ?? []).filter((p) => (p.images?.length ?? 0) > 0);
  const setPhoto = (id: string, photo: PhotoState) => setPhotos((all) => ({ ...all, [id]: photo }));

  const toggle = (id: string, imageUrl: string | undefined) => {
    if (picked.includes(id)) {
      setPicked((ids) => ids.filter((x) => x !== id));
      return;
    }
    if (picked.length >= MAX) {
      showAlert(t('storyCollections.notice'), t('storyCollections.maxReached'));
      return;
    }
    setPicked((ids) => [...ids, id]);
    if (!photos[id] || photos[id] === 'failed') {
      if (!imageUrl) {
        setPhoto(id, 'failed');
        return;
      }
      setPhoto(id, 'loading');
      void listingPhoto(imageUrl, id).then((photo) => setPhoto(id, photo ?? 'failed'));
    }
  };

  const changePhoto = async (id: string) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    const asset = result.canceled ? null : result.assets?.[0];
    if (!asset) return;
    setPhoto(id, 'loading');
    setPhoto(id, (await pickedPhoto(asset)) ?? 'failed');
  };

  const ready = picked.map((id) => photos[id]).filter((p): p is CollectionPhoto => typeof p === 'object');
  const allReady = picked.length >= MIN && ready.length === picked.length;
  const size = sizeLabel(totalBytes(ready));
  const sizeText =
    size.unit === 'mb'
      ? t('storyCollections.sizeMb', { value: size.value })
      : t('storyCollections.sizeKb', { value: size.value });
  const busy = progress !== null;

  const onPublish = async () => {
    setProgress(0);
    try {
      const published = await publishCollection({
        title: title.trim(),
        items: picked.map((propertyId) => ({ propertyId, photo: photos[propertyId] as CollectionPhoto })),
        audience: audienceBody(audience).audience,
        campaignId: campaign.campaignId,
        onProgress: setProgress,
      });
      void qc.invalidateQueries({ queryKey: [COLLECTIONS_KEY] });
      void qc.invalidateQueries({ queryKey: ['stories'] });
      void qc.invalidateQueries({ queryKey: [CAMPAIGNS_KEY] });
      showAlert(
        t('storyCollections.published'),
        t('storyCollections.publishedBody', { count: published.stories.length }),
      );
      router.back();
    } catch (error) {
      // Always: none of them went out
      showAlert(t('storyCollections.failed'), getApiErrorMessage(error, t('storyCollections.retry')));
    } finally {
      setProgress(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('storyCollections.title')} onBack={() => router.back()} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 18 }}
        >
          <View className="gap-2">
            <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
              {t('storyCollections.name')}
            </Text>
            <TextInput
              testID="collection-title"
              className="h-11 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]"
              style={{ textAlign: INPUT_ALIGN }}
              placeholder={t('storyCollections.namePlaceholder')}
              placeholderTextColor="#9A9A9A"
              maxLength={60}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View className="gap-2">
            <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
              {t('storyCollections.listings')}
            </Text>
            <Text style={TEXT_DIR} className="font-cairo text-[12px] leading-[18px] text-[#6B6A6A]">
              {t('storyCollections.listingsHint')}
            </Text>
            {listings.isLoading ? (
              <ActivityIndicator className="py-3" color="#15304D" />
            ) : active.length === 0 ? (
              <Text testID="collection-no-listings" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
                {t('storyCollections.noListings')}
              </Text>
            ) : (
              active.map((p) => {
                const order = picked.indexOf(p.id);
                const photo = photos[p.id];
                const thumb = typeof photo === 'object' ? photo.uri : p.images?.[0];
                return (
                  <View key={p.id} className="flex-row items-center gap-3 rounded-md border border-[#ECECEC] bg-white p-2">
                    <TouchableOpacity
                      testID={`collection-listing-${p.id}`}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: order >= 0 }}
                      activeOpacity={0.7}
                      disabled={busy}
                      onPress={() => toggle(p.id, p.images?.[0])}
                      className="flex-1 flex-row items-center gap-3"
                    >
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-full ${order >= 0 ? 'bg-[#15304D]' : 'border border-[#C9C9C9]'}`}
                      >
                        {order >= 0 && (
                          <Text className="font-cairo-bold text-[12px] text-white">
                            {t('storyCollections.order', { n: order + 1 })}
                          </Text>
                        )}
                      </View>
                      <View className="h-14 w-10 items-center justify-center overflow-hidden rounded bg-[#F1F5F9]">
                        {photo === 'loading' ? (
                          <ActivityIndicator size="small" color="#15304D" />
                        ) : thumb ? (
                          <Image source={{ uri: thumb }} style={{ width: 40, height: 56 }} contentFit="cover" />
                        ) : (
                          <Feather name="image" size={16} color="#9A9A9A" />
                        )}
                      </View>
                      <View className="flex-1">
                        <Text style={TEXT_DIR} numberOfLines={1} className="font-cairo-semibold text-[13px] text-[#111111]">
                          {[p.categoryLabel ?? p.type, p.location].filter(Boolean).join(' · ')}
                        </Text>
                        {order >= 0 && photo === 'failed' && (
                          <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#B42318]">
                            {t('storyCollections.photoFailed')}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                    {order >= 0 && (
                      <TouchableOpacity
                        testID={`collection-photo-${p.id}`}
                        disabled={busy}
                        onPress={() => void changePhoto(p.id)}
                      >
                        <Text className="font-cairo-semibold text-[12px] text-[#15304D]">
                          {t('storyCollections.changePhoto')}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
          </View>

          <View className="gap-2">
            <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
              {t('storyCollections.audience')}
            </Text>
            <TouchableOpacity
              testID="collection-audience"
              accessibilityRole="button"
              activeOpacity={0.7}
              disabled={busy}
              onPress={() => audienceSheet.current?.present()}
              className="h-11 flex-row items-center gap-2 rounded-md border border-[#ECECEC] bg-white px-3"
            >
              <Feather name={audience.mode === 'EVERYONE' ? 'globe' : 'lock'} size={16} color="#15304D" />
              <Text style={TEXT_DIR} className="flex-1 font-cairo-semibold text-[14px] text-[#111111]" numberOfLines={1}>
                {audienceLabel(audience)}
              </Text>
            </TouchableOpacity>
          </View>

          {campaign.offered && (
            <View className="gap-2">
              <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
                {t('storyCollections.campaign')}
              </Text>
              <TouchableOpacity
                testID="collection-campaign"
                accessibilityRole="button"
                activeOpacity={0.7}
                disabled={busy}
                onPress={() => campaignSheet.current?.present()}
                className="h-11 flex-row items-center gap-2 rounded-md border border-[#ECECEC] bg-white px-3"
              >
                <Feather name="flag" size={16} color="#15304D" />
                <Text style={TEXT_DIR} className="flex-1 font-cairo-semibold text-[14px] text-[#111111]" numberOfLines={1}>
                  {campaign.name ?? t('storyCollections.noCampaign')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {ready.length > 0 && (
            <Text testID="collection-size" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
              {t('storyCollections.size', { size: sizeText })}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomBar>
        <SheetButton
          testID="collection-publish"
          label={
            busy
              ? t('storyCollections.uploading', { percent: Math.round((progress ?? 0) * 100) })
              : t('storyCollections.publish')
          }
          loading={busy}
          disabled={busy || !allReady || !title.trim()}
          onPress={() => void onPublish()}
        />
      </BottomBar>

      <AudienceSheet ref={audienceSheet} value={audience} onChange={setAudience} />
      {campaign.offered && (
        <RadioSelectionSheet
          ref={campaignSheet}
          title={t('storyCollections.campaign')}
          options={campaign.options}
          selectedValue={campaign.selectedValue}
          onSelect={campaign.pick}
        />
      )}
    </SafeAreaView>
  );
}
