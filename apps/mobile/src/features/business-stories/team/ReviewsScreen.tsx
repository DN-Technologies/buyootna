import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { type ReviewDecision, type ReviewItem, type ReviewStep, teamService } from '@/shared/api/team.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { formatDayLabel, formatMessageTime } from '@/shared/utils/chatDate';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

export const REVIEWS_KEY = 'story-reviews';

const stepLabel = (step: ReviewStep) => {
  if (step.action === 'SUBMITTED') return t('storyReview.stepSubmitted');
  if (step.action === 'APPROVED') return t('storyReview.stepApproved');
  if (step.action === 'REJECTED') return t('storyReview.stepRejected');
  return t('storyReview.stepChanges');
};

// «اليوم 2:05 م» in the app's language (the chat's own formatting)
const when = (iso: string) => `${formatDayLabel(new Date(iso))} ${formatMessageTime(iso)}`;

function ReviewCard({ item, businessId }: { item: ReviewItem; businessId?: string }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<ReviewDecision | null>(null);
  const reasonOk = reason.trim().length >= 3;

  const decide = async (decision: ReviewDecision) => {
    setBusy(decision);
    try {
      await teamService.decide(item.id, decision, decision === 'approve' ? undefined : reason.trim(), businessId);
      showAlert(
        decision === 'approve'
          ? t('storyReview.approvedDone')
          : decision === 'reject'
            ? t('storyReview.rejectedDone')
            : t('storyReview.changesDone'),
      );
      await qc.invalidateQueries({ queryKey: [REVIEWS_KEY] });
    } catch (error) {
      showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry')));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View testID={`review-${item.id}`} className="gap-3 rounded-md border border-[#ECECEC] bg-white p-3">
      <View className="flex-row gap-3">
        <Image
          source={{ uri: item.mediaType === 'VIDEO' ? (item.posterUrl ?? item.mediaUrl) : item.mediaUrl }}
          style={{ width: 90, height: 160, borderRadius: 8, backgroundColor: '#F1F5F9' }}
          contentFit="cover"
        />
        <View className="flex-1 gap-1">
          <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
            {item.byName ?? t('storyReview.someone')}
          </Text>
          <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#111111]">
            {item.caption || t('storyReview.noCaption')}
          </Text>
          {item.history.map((step, i) => (
            <Text key={i} style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
              {[stepLabel(step), when(step.createdAt), step.reason].filter(Boolean).join(' · ')}
            </Text>
          ))}
        </View>
      </View>
      <TextInput
        testID={`review-reason-${item.id}`}
        className="h-10 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[13px] text-[#111111]"
        style={{ textAlign: INPUT_ALIGN }}
        placeholder={t('storyReview.reasonPlaceholder')}
        placeholderTextColor="#9A9A9A"
        maxLength={300}
        value={reason}
        onChangeText={setReason}
      />
      <View className="flex-row gap-2">
        <TouchableOpacity
          testID={`review-approve-${item.id}`}
          accessibilityRole="button"
          disabled={!!busy}
          onPress={() => void decide('approve')}
          className="h-9 flex-1 items-center justify-center rounded-full bg-[#15304D]"
        >
          {busy === 'approve' ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text className="font-cairo-semibold text-[13px] text-white">{t('storyReview.approve')}</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          testID={`review-changes-${item.id}`}
          accessibilityRole="button"
          disabled={!!busy || !reasonOk}
          onPress={() => void decide('changes')}
          className={`h-9 flex-1 items-center justify-center rounded-full border ${reasonOk ? 'border-[#15304D]' : 'border-[#C9C9C9]'} bg-white`}
        >
          <Text className={`font-cairo-semibold text-[13px] ${reasonOk ? 'text-[#15304D]' : 'text-[#9A9A9A]'}`}>
            {t('storyReview.askChanges')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID={`review-reject-${item.id}`}
          accessibilityRole="button"
          disabled={!!busy || !reasonOk}
          onPress={() => void decide('reject')}
          className={`h-9 flex-1 items-center justify-center rounded-full border ${reasonOk ? 'border-[#B42318]' : 'border-[#C9C9C9]'} bg-white`}
        >
          <Text className={`font-cairo-semibold text-[13px] ${reasonOk ? 'text-[#B42318]' : 'text-[#9A9A9A]'}`}>
            {t('storyReview.reject')}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={TEXT_DIR} className="font-cairo text-[11px] text-[#6B6A6A]">
        {t('storyReview.reasonHint')}
      </Text>
    </View>
  );
}

/**
 * Business Stories F2 «مراجعة القصص»: the owner's queue (on its persona) or
 * a manager's (`?businessId=`). Approve publishes it now as the business;
 * «طلب تعديل» and «رفض» need a reason, which the editor sees.
 */
export default function ReviewsScreen() {
  const router = useRouter();
  const { businessId } = useLocalSearchParams<{ businessId?: string }>();
  const queue = useQuery({
    queryKey: [REVIEWS_KEY, businessId ?? 'own'],
    queryFn: () => teamService.reviews(businessId),
  });

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('storyReview.title')} onBack={() => router.back()} />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 12 }}
        >
          {queue.isLoading ? (
            <ActivityIndicator color="#15304D" />
          ) : queue.isError ? (
            <TouchableOpacity testID="reviews-retry" onPress={() => void queue.refetch()}>
              <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#B42318]">
                {t('storyTeam.loadFailed')}
              </Text>
            </TouchableOpacity>
          ) : !queue.data?.length ? (
            <Text testID="reviews-empty" style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
              {t('storyReview.empty')}
            </Text>
          ) : (
            queue.data.map((item) => <ReviewCard key={item.id} item={item} businessId={businessId} />)
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
