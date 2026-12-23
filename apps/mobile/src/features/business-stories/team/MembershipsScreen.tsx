import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { type Membership, teamService } from '@/shared/api/team.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

import TeamDrafts, { TEAM_DRAFTS_KEY } from './TeamDrafts';
import { postTeamStory } from './teamPost';
import { MEMBERSHIPS_KEY, useMemberships } from './useTeam';

function Pill({ label, onPress, testID, tone = 'primary', disabled }: {
  label: string;
  onPress: () => void;
  testID: string;
  tone?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
}) {
  const style =
    tone === 'primary'
      ? 'bg-[#15304D]'
      : tone === 'danger'
        ? 'border border-[#B42318] bg-white'
        : 'border border-[#15304D] bg-white';
  const text = tone === 'primary' ? 'text-white' : tone === 'danger' ? 'text-[#B42318]' : 'text-[#15304D]';
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={`h-9 flex-1 items-center justify-center rounded-full ${style}`}
    >
      <Text className={`font-cairo-semibold text-[13px] ${text}`}>{label}</Text>
    </TouchableOpacity>
  );
}

/**
 * A photo story for the business: a manager publishes it; F2: an editor
 * sends it for review.
 */
function PostForBusiness({ membership, onSent }: { membership: Membership; onSent?: () => void }) {
  const forReview = membership.role === 'EDITOR';
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (!result.canceled && result.assets?.[0]) setAsset(result.assets[0]);
  };

  const publish = async () => {
    if (!asset) return;
    setBusy(true);
    try {
      await postTeamStory({ businessId: membership.business.id, asset, caption, forReview });
      setAsset(null);
      setCaption('');
      onSent?.();
      if (forReview) showAlert(t('storyReview.sentTitle'), t('storyReview.sentBody'));
      else showAlert(t('storyTeam.postedTitle'), t('storyTeam.postedBody', { business: membership.business.name }));
    } catch (error) {
      showAlert(t('storyTeam.postFailed'), getApiErrorMessage(error, t('storyTeam.retry')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-2">
      {asset ? (
        <View className="flex-row items-center gap-3">
          <Image source={{ uri: asset.uri }} style={{ width: 48, height: 84, borderRadius: 6 }} contentFit="cover" />
          <TextInput
            testID={`membership-caption-${membership.id}`}
            className="h-11 flex-1 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]"
            style={{ textAlign: INPUT_ALIGN }}
            placeholder={t('storyTeam.captionPlaceholder')}
            placeholderTextColor="#9A9A9A"
            maxLength={200}
            value={caption}
            onChangeText={setCaption}
          />
        </View>
      ) : null}
      <View className="flex-row gap-2">
        <Pill
          testID={`membership-pick-${membership.id}`}
          tone="outline"
          disabled={busy}
          label={asset ? t('storyTeam.changePhoto') : forReview ? t('storyReview.prepare') : t('storyTeam.post')}
          onPress={() => void pick()}
        />
        {asset ? (
          <Pill
            testID={`membership-publish-${membership.id}`}
            disabled={busy}
            label={
              busy
                ? t('storyTeam.publishing')
                : forReview
                  ? t('storyReview.send')
                  : t('storyTeam.publish')
            }
            onPress={() => void publish()}
          />
        ) : null}
      </View>
      <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
        {forReview ? t('storyReview.editorHint') : t('storyTeam.everyone')}
      </Text>
    </View>
  );
}

/**
 * Business Stories F1, the member's side: invites to accept or decline,
 * and the teams they're in (a manager posts a story for the business from
 * here; anyone may leave).
 */
export default function MembershipsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const memberships = useMemberships();

  const act = (call: Promise<Membership[]>) =>
    call
      .then((data) => qc.setQueriesData({ queryKey: [MEMBERSHIPS_KEY] }, data))
      .catch((error: unknown) => showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry'))));

  const leave = (m: Membership) =>
    showAlert(t('storyTeam.leaveTitle'), t('storyTeam.leaveBody', { business: m.business.name }), [
      { text: t('storyTeam.cancel'), style: 'cancel' },
      { text: t('storyTeam.leave'), style: 'destructive', onPress: () => void act(teamService.leave(m.id)) },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('storyTeam.myTeams')} onBack={() => router.back()} />
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 12 }}
      >
        {memberships.isLoading ? (
          <ActivityIndicator color="#15304D" />
        ) : memberships.isError ? (
          <TouchableOpacity testID="memberships-retry" onPress={() => void memberships.refetch()}>
            <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#B42318]">
              {t('storyTeam.loadFailed')}
            </Text>
          </TouchableOpacity>
        ) : !memberships.data?.length ? (
          <Text testID="memberships-empty" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
            {t('storyTeam.noTeams')}
          </Text>
        ) : (
          memberships.data.map((m) => (
            <View key={m.id} testID={`membership-${m.id}`} className="gap-3 rounded-md border border-[#ECECEC] bg-white p-3">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#F1F5F9]">
                  {m.business.logoUrl ? (
                    <Image source={{ uri: m.business.logoUrl }} style={{ width: 40, height: 40 }} contentFit="cover" />
                  ) : (
                    <Feather name="briefcase" size={16} color="#15304D" />
                  )}
                </View>
                <View className="flex-1">
                  <Text style={TEXT_DIR} numberOfLines={1} className="font-cairo-semibold text-[14px] text-[#111111]">
                    {m.business.name}
                  </Text>
                  <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
                    {m.status === 'INVITED'
                      ? t('storyTeam.invitedAs', {
                          role: m.role === 'MANAGER' ? t('storyTeam.roleManager') : t('storyTeam.roleEditor'),
                        })
                      : m.role === 'MANAGER'
                        ? t('storyTeam.roleManager')
                        : t('storyTeam.roleEditor')}
                  </Text>
                </View>
              </View>
              {m.status === 'INVITED' ? (
                <View className="flex-row gap-2">
                  <Pill
                    testID={`membership-accept-${m.id}`}
                    label={t('storyTeam.accept')}
                    onPress={() => void act(teamService.accept(m.id))}
                  />
                  <Pill
                    testID={`membership-decline-${m.id}`}
                    tone="outline"
                    label={t('storyTeam.decline')}
                    onPress={() => void act(teamService.decline(m.id))}
                  />
                </View>
              ) : (
                <>
                  <PostForBusiness
                    membership={m}
                    onSent={() => void qc.invalidateQueries({ queryKey: [TEAM_DRAFTS_KEY, m.business.id] })}
                  />
                  {m.role === 'EDITOR' ? (
                    <TeamDrafts businessId={m.business.id} />
                  ) : (
                    <Pill
                      testID={`membership-reviews-${m.id}`}
                      tone="outline"
                      label={t('storyReview.open')}
                      onPress={() => router.push(`/stories/reviews?businessId=${m.business.id}` as never)}
                    />
                  )}
                  <Pill testID={`membership-leave-${m.id}`} tone="danger" label={t('storyTeam.leave')} onPress={() => leave(m)} />
                </>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
