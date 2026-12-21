import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { AuctionsIcon, ChatIcon, DealsIcon, SavedIcon } from '@/assets/icons/more';
// The same icons as the signed-in settings (الدعم والمساعدة, السياسات)
import {
  CallIcon,
  InfoIcon,
  PrivacyIcon,
  ShowIcon,
  TermsIcon,
} from '@/assets/icons/settings';
import LanguageMenuItem from '@/shared/components/ui/LanguageMenuItem';
import MenuItem from '@/shared/components/ui/MenuItem';
import { FEATURES } from '@/shared/config/features';
import { useLanguageChoice } from '@/shared/hooks/config/useLanguageChoice';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

import MenuSection from './MenuSection';
import { BellIcon } from './moreScreenIcons';

interface GuestMenuSectionsProps {
  guardAction: (action: () => void) => void;
}

/** The More screen's menu sections for a logged-out guest -- activity/chat
 * actions are gated behind guardAction (prompts login), support/policy
 * links are not. */
export default function GuestMenuSections({
  guardAction,
}: GuestMenuSectionsProps) {
  const router = useRouter();
  const languageChoice = useLanguageChoice();

  return (
    <View className="gap-6 px-5">
      <MenuSection title={t('more.menu.activity')}>
        <MenuItem
          icon={ChatIcon}
          title={t('more.menu.chats')}
          onPress={() => guardAction(() => router.push('/chat'))}
        />
        <MenuItem
          icon={SavedIcon}
          title={t('more.menu.saved')}
          onPress={() => guardAction(() => router.push('/favorites'))}
        />
        <MenuItem
          icon={BellIcon}
          title={t('more.menu.notificationsShort')}
          onPress={() =>
            guardAction(() => router.push('/notification-list'))
          }
        />
      </MenuSection>

      {/* الصفقات and المزادات come later (shared/config/features.ts) */}
      {(FEATURES.deals || FEATURES.auctions) && (
        <MenuSection title={t('more.menu.services')}>
          {FEATURES.deals && (
            <MenuItem
              icon={DealsIcon}
              title={t('more.menu.deals')}
              onPress={() =>
                showAlert(t('more.menu.soon'), t('more.menu.dealsSoon'))
              }
            />
          )}
          {FEATURES.auctions && (
            <MenuItem
              icon={AuctionsIcon}
              title={t('more.menu.auctions')}
              onPress={() =>
                showAlert(t('more.menu.soon'), t('more.menu.auctionsSoon'))
              }
            />
          )}
        </MenuSection>
      )}

      {languageChoice.visible && (
        <MenuSection title={t('settings.language.title')}>
          <LanguageMenuItem
            label={languageChoice.label}
            onPress={languageChoice.choose}
          />
        </MenuSection>
      )}

      <MenuSection title={t('more.menu.support')}>
        <MenuItem
          icon={InfoIcon}
          title={t('more.menu.about')}
          onPress={() => router.push('/about')}
        />
        <MenuItem
          icon={ShowIcon}
          title={t('more.menu.faq')}
          onPress={() => router.push('/faq')}
        />
        <MenuItem
          icon={CallIcon}
          title={t('more.menu.contact')}
          onPress={() => router.push('/contact')}
        />
      </MenuSection>

      <MenuSection title={t('more.menu.policies')}>
        <MenuItem
          icon={PrivacyIcon}
          title={t('auth.terms.privacyPolicy')}
          onPress={() => router.push('/privacy')}
        />
        <MenuItem
          icon={TermsIcon}
          title={t('more.menu.terms')}
          onPress={() => router.push('/terms')}
        />
      </MenuSection>
    </View>
  );
}
