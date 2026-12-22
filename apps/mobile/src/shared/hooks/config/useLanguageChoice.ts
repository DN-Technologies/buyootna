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
        t('settings.language.failed'),
        t('settings.language.waitForStory'),
      );
      return;
    }
    try {
      await switchLanguage(isEnglish ? 'ar' : 'en');
    } catch {
      showAlert(t('settings.language.failed'), t('common.pleaseTryAgain'));
    }
  };

  const choose = () =>
    showAlert(
      t('settings.language.change'),
      t('settings.language.restartNotice'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('settings.language.confirm'), onPress: () => void change() },
      ],
    );

  return {
    visible,
    choose,
    // The language it switches to, in that language, so it can be found by
    // someone who can't read the current one
    // i18n-ok: the language's own name
    label: isEnglish ? 'العربية' : 'English',
  };
}
