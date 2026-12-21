import { useRouter } from 'expo-router';
import { View } from 'react-native';

import {
  AuctionsIcon,
  BillIcon,
  ChatIcon,
  DealsIcon,
  MoneyIcon,
  QuotaIcon,
  SavedIcon,
  SettingsIcon,
  StarIcon,
} from '@/assets/icons/more';
import MenuItem from '@/shared/components/ui/MenuItem';
import { FEATURES } from '@/shared/config/features';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

import MenuSection from './MenuSection';
import { BellIcon } from './moreScreenIcons';

interface IndividualMenuSectionsProps {
  unreadChatCount: number;
  unreadNotificationsCount: number;
}

/** The More screen's menu sections for a logged-in individual user. */
export default function IndividualMenuSections({
  unreadChatCount,
  unreadNotificationsCount,
}: IndividualMenuSectionsProps) {
  const router = useRouter();

  return (
    <View className="gap-6 px-5">
      <MenuSection title={t('more.menu.activity')}>
        <MenuItem
          icon={ChatIcon}
          title={t('more.menu.chats')}
          badgeCount={unreadChatCount}
          onPress={() => router.push('/chat')}
        />
        <MenuItem
          icon={SavedIcon}
          title={t('more.menu.saved')}
          onPress={() => router.push('/favorites')}
        />
        <MenuItem
          icon={BellIcon}
          title={t('more.menu.notificationsShort')}
          badgeCount={unreadNotificationsCount}
          onPress={() => router.push('/notification-list')}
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

      <MenuSection title={t('more.menu.reviews')}>
        <MenuItem
          icon={StarIcon}
          title={t('more.menu.reviewsLong')}
          onPress={() => router.push('/reviews')}
        />
      </MenuSection>

      <MenuSection title={t('more.menu.account')}>
        <MenuItem
          icon={QuotaIcon}
          title={t('more.menu.plans')}
          onPress={() => router.push('/plans')}
        />
        <MenuItem
          icon={MoneyIcon}
          title={t('more.menu.accountBalance')}
          onPress={() => router.push('/account-balance')}
        />
        <MenuItem
          icon={BillIcon}
          title={t('more.menu.invoices')}
          onPress={() => router.push('/invoices')}
        />
        <MenuItem
          icon={BillIcon}
          title={t('more.menu.serviceInvoices')}
          onPress={() => router.push('/service-invoices')}
        />
      </MenuSection>

      <MenuSection title={t('more.menu.settings')}>
        <MenuItem
          icon={SettingsIcon}
          title={t('more.menu.accountSettings')}
          onPress={() => router.push('/settings')}
        />
      </MenuSection>
    </View>
  );
}
