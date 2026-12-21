import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import ActivityGuestView from '@/features/individual/components/activity/ActivityGuestView';
import ActivityHeader from '@/features/individual/components/activity/ActivityHeader';
import ActivityList from '@/features/individual/components/activity/ActivityList';
import ActivitySheets from '@/features/individual/components/activity/ActivitySheets';
import ActivitySuccessToast from '@/features/individual/components/activity/ActivitySuccessToast';
import ActivityTabsRow from '@/features/individual/components/activity/ActivityTabsRow';
import AdsOptionsMenu from '@/features/individual/components/activity/ads/AdsOptionsMenu';
import AlertDeleteToast from '@/features/individual/components/activity/alerts/AlertDeleteToast';
import AlertsOptionsMenu from '@/features/individual/components/activity/alerts/AlertsOptionsMenu';
import {
  ADD_ROUTE_BY_TAB,
  TABS,
} from '@/features/individual/components/activity/constants';
import { useActivityScreen } from '@/features/individual/hooks/useActivityScreen';
import { t } from '@/shared/i18n';
import { startNewAd } from '@/shared/navigation/newAdLauncher';

export default function ActivityScreen() {
  const screen = useActivityScreen();
  const {
    token,
    activeTab,
    setActiveTab,
    isAdsTab,
    isOffersTab,
    isAlertsTab,
    sortBy,
    setSortBy,
    dealFilter,
    setDealFilter,
    sortSheetRef,
    filterSheetRef,
    toast,
    adActions,
    alertActions,
    requestActions,
  } = screen;

  // Handle redirect to login if unauthenticated. Must stay below every hook.
  if (!token) {
    return <ActivityGuestView onMenuPress={adActions.handleMenuPress} />;
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <ActivityHeader
        // A new ad asks for the package first, as the tab bar's «+» does
        onAddPress={() =>
          activeTab === 'ads'
            ? startNewAd()
            : router.push(ADD_ROUTE_BY_TAB[activeTab] as any)
        }
        onMenuPress={
          isAlertsTab
            ? alertActions.handleOpenOptionsMenu
            : isOffersTab
              ? // عروضي has its own ⋮ menu (delete all offers) — never the
                // ads options menu / delete-all sheet (QA)
                requestActions.openMenu
              : adActions.handleMenuPress
        }
      />

      <ActivityTabsRow
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        // تصفية البحث: the ads tab filters by deal type (the status chips
        // are on the screen), عروضي by service
        onFilterPress={
          isAdsTab
            ? () => filterSheetRef.current?.present()
            : isOffersTab
              ? () => requestActions.filterSheetRef.current?.present()
              : undefined
        }
        isFilterActive={
          (isAdsTab && dealFilter !== 'ALL') ||
          (isOffersTab && requestActions.isFilterActive)
        }
        onSortPress={() =>
          (isOffersTab
            ? requestActions.sortSheetRef
            : sortSheetRef
          ).current?.present()
        }
      />

      <ActivityList screen={screen} />

      <ActivitySheets
        adActions={adActions}
        alertActions={alertActions}
        requestActions={requestActions}
        sortSheetRef={sortSheetRef}
        sortBy={sortBy}
        onSortChange={setSortBy}
        filterSheetRef={filterSheetRef}
        dealFilter={dealFilter}
        onDealFilterChange={setDealFilter}
      />

      <AlertsOptionsMenu
        visible={alertActions.isOptionsMenuVisible}
        onClose={alertActions.handleCloseOptionsMenu}
        onDeleteAllPress={alertActions.handlePromptDeleteAllAlerts}
      />

      {/* Header "⋮" on عروضي: delete all offers */}
      <AlertsOptionsMenu
        visible={requestActions.isMenuVisible}
        onClose={requestActions.closeMenu}
        onDeleteAllPress={requestActions.promptDeleteAll}
        deleteAllLabel={t('activity.requests.deleteAll')}
        deleteAllTestID="delete-all-offers-menu-item"
        deleteAllDisabled={!requestActions.hasRequests}
      />

      {/* Header "⋮" on the ads tab: options menu for ads */}
      <AdsOptionsMenu
        visible={adActions.isOptionsMenuVisible}
        onClose={adActions.handleCloseOptionsMenu}
        allHidden={adActions.allHidden}
        onToggleVisibilityPress={adActions.handlePromptToggleVisibility}
        onDeleteAllPress={adActions.handlePromptDeleteAll}
        disabled={adActions.listedAdsCount === 0}
      />

      <ActivitySuccessToast
        visible={toast.visible}
        message={toast.message}
        subtitle={toast.subtitle}
        bottomOffset={toast.bottomOffset}
        fadeAnim={toast.fadeAnim}
        slideAnim={toast.slideAnim}
      />

      <AlertDeleteToast
        visible={alertActions.isDeleteToastVisible}
        onUndo={alertActions.handleUndoDeleteAlert}
        onDismiss={alertActions.handleDismissDeleteToast}
      />
    </SafeAreaView>
  );
}
