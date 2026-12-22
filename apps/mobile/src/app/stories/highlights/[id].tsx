import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import {
  useHighlightMutations,
  useMyHighlights,
} from '@/features/stories/hooks/useStoryHighlights';
import HighlightForm from '@/features/stories/studio/HighlightForm';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

/** Editing one of the profile's highlights: name, stories, cover; or deleting it. */
export default function EditHighlightRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useMyHighlights();
  const { update, remove } = useHighlightMutations();
  const highlight = data?.highlights.find((h) => h.id === id);

  if (isLoading || !highlight) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color="#15304D" />
      </View>
    );
  }

  return (
    <HighlightForm
      heading={t('chat.highlight.edit')}
      initial={highlight}
      saving={update.isPending || remove.isPending}
      onSave={async (value) => {
        try {
          await update.mutateAsync({ id: highlight.id, input: value });
          router.back();
        } catch {
          showAlert(t('companyApp.saveFailed'), t('chat.tryAgain'));
        }
      }}
      onDelete={() =>
        showAlert(t('chat.highlight.deleteTitle'), t('chat.highlight.deleteBody'), [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('officeApp.delete'),
            style: 'destructive',
            onPress: () =>
              remove.mutate(highlight.id, { onSuccess: () => router.back() }),
          },
        ])
      }
    />
  );
}
