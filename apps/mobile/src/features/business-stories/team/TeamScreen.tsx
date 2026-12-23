import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { type Team, type TeamMember, type TeamRole, teamService } from '@/shared/api/team.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

import { TEAM_KEY, useTeam } from './useTeam';

const roleLabel = (role: TeamRole) =>
  role === 'MANAGER' ? t('storyTeam.roleManager') : t('storyTeam.roleEditor');

function RolePicker({ value, onChange, testID }: { value: TeamRole; onChange: (r: TeamRole) => void; testID: string }) {
  return (
    <View className="flex-row gap-2">
      {(['MANAGER', 'EDITOR'] as const).map((role) => (
        <TouchableOpacity
          key={role}
          testID={`${testID}-${role}`}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === role }}
          onPress={() => onChange(role)}
          className={`h-9 flex-1 items-center justify-center rounded-full border ${value === role ? 'border-[#15304D] bg-[#15304D]' : 'border-[#C9C9C9] bg-white'}`}
        >
          <Text className={`font-cairo-semibold text-[13px] ${value === role ? 'text-white' : 'text-[#111111]'}`}>
            {roleLabel(role)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

/**
 * Business Stories F1 «فريق العمل», the owner's side: invite by phone as a
 * manager (posts stories for the business) or an editor (F2: drafts for
 * review), change a role, remove someone (immediate).
 */
export default function TeamScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const team = useTeam();
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<TeamRole>('MANAGER');
  const [busy, setBusy] = useState(false);

  const put = (data: Team) => qc.setQueriesData({ queryKey: [TEAM_KEY] }, data);

  const invite = async () => {
    setBusy(true);
    try {
      await teamService.invite(phone.trim(), role);
      setPhone('');
      void qc.invalidateQueries({ queryKey: [TEAM_KEY] });
      // The same words whether or not the number has an account
      showAlert(t('storyTeam.sent'), t('storyTeam.sentBody'));
    } catch (error) {
      showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry')));
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (member: TeamMember, next: TeamRole) => {
    if (next === member.role) return;
    try {
      put(await teamService.changeRole(member.id, next));
    } catch (error) {
      showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry')));
    }
  };

  const remove = (member: TeamMember) =>
    showAlert(t('storyTeam.removeTitle'), t('storyTeam.removeBody'), [
      { text: t('storyTeam.cancel'), style: 'cancel' },
      {
        text: t('storyTeam.remove'),
        style: 'destructive',
        onPress: () => {
          void teamService
            .remove(member.id)
            .then(put)
            .catch((error: unknown) =>
              showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry'))),
            );
        },
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('storyTeam.title')} onBack={() => router.back()} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 18 }}
        >
          <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
            {t('storyTeam.intro')}
          </Text>

          <TouchableOpacity
            testID="team-reviews"
            accessibilityRole="button"
            onPress={() => router.push('/stories/reviews' as never)}
            className="h-10 items-center justify-center rounded-full border border-[#15304D] bg-white"
          >
            <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('storyReview.open')}</Text>
          </TouchableOpacity>

          <View className="gap-2 rounded-md border border-[#ECECEC] bg-white p-3">
            <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
              {t('storyTeam.invite')}
            </Text>
            <TextInput
              testID="team-phone"
              className="h-11 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]"
              style={{ textAlign: INPUT_ALIGN }}
              placeholder={t('storyTeam.phonePlaceholder')}
              placeholderTextColor="#9A9A9A"
              keyboardType="phone-pad"
              maxLength={20}
              value={phone}
              onChangeText={setPhone}
            />
            <RolePicker value={role} onChange={setRole} testID="team-invite-role" />
            <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
              {role === 'MANAGER' ? t('storyTeam.managerHint') : t('storyReview.editorRoleHint')}
            </Text>
            <TouchableOpacity
              testID="team-invite"
              accessibilityRole="button"
              disabled={busy || phone.trim().length < 8}
              onPress={() => void invite()}
              className={`h-10 items-center justify-center rounded-full ${busy || phone.trim().length < 8 ? 'bg-[#C9C9C9]' : 'bg-[#15304D]'}`}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="font-cairo-semibold text-[14px] text-white">{t('storyTeam.send')}</Text>
              )}
            </TouchableOpacity>
          </View>

          <View className="gap-2">
            <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
              {t('storyTeam.members')}
            </Text>
            {team.isLoading ? (
              <ActivityIndicator color="#15304D" />
            ) : team.isError ? (
              <TouchableOpacity testID="team-retry" onPress={() => void team.refetch()}>
                <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#B42318]">
                  {t('storyTeam.loadFailed')}
                </Text>
              </TouchableOpacity>
            ) : !team.data?.members.length ? (
              <Text testID="team-empty" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
                {t('storyTeam.empty')}
              </Text>
            ) : (
              team.data.members.map((m) => (
                <View
                  key={m.id}
                  testID={`team-member-${m.id}`}
                  className="gap-2 rounded-md border border-[#ECECEC] bg-white p-3"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-1">
                      <Text style={TEXT_DIR} numberOfLines={1} className="font-cairo-semibold text-[14px] text-[#111111]">
                        {m.name ?? m.phone}
                      </Text>
                      <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
                        {m.status === 'INVITED'
                          ? t('storyTeam.pending')
                          : t('storyTeam.published', { count: m.storiesPublished })}
                      </Text>
                    </View>
                    <TouchableOpacity testID={`team-remove-${m.id}`} onPress={() => remove(m)}>
                      <Text className="font-cairo-semibold text-[12px] text-[#B42318]">
                        {m.status === 'INVITED' ? t('storyTeam.cancelInvite') : t('storyTeam.remove')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <RolePicker value={m.role} onChange={(r) => void changeRole(m, r)} testID={`team-role-${m.id}`} />
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
