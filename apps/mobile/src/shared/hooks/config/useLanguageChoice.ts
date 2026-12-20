import { storyPostBusy,useStoryUploadStore } from '@/features/stories/storyUploadStore';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { isEnglish, t } from '@/shared/i18n';
import { englishSupported } from '@/shared/i18n/language';
import { showAlert } from '@/shared/utils/alert';
import { switchLanguage } from '@/shared/utils/rtl';

/**
 * The «اللغة» row: offered while the `english-language` flag is on, and
 * always to someone already in English, so they can go back to Arabic even
 * with the flag off.
 */
export function useLanguageChoice() {
  const flagOn = useFeatureFlag('english-language');
  const visible = isEnglish || (flagOn && englishSupported());

  const change = async () => {
    if (storyPostBusy(useStoryUploadStore.getState().post)) {
      showAlert(
        t('تعذر تغيير اللغة'),
        t('انتظر حتى ينتهي نشر القصة، ثم غيّر اللغة.'),
      );
      return;
    }
    try {
      await switchLanguage(isEnglish ? 'ar' : 'en');
    } catch {
      showAlert(t('تعذر تغيير اللغة'), t('يرجى المحاولة مرة أخرى.'));
    }
  };

  const choose = () =>
    showAlert(
      t('تغيير اللغة'),
      t('سيُعاد تشغيل التطبيق لتغيير اللغة.'),
      [
        { text: t('إلغاء'), style: 'cancel' },
        { text: t('تغيير'), onPress: () => void change() },
      ],
    );

  return {
    visible,
    choose,
    // The language it switches to, in that language, so it can be found by
    // someone who can't read the current one
    label: isEnglish ? 'العربية' : 'English',
  };
}
