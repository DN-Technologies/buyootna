import { CommonActions, useFocusEffect } from '@react-navigation/native';
import { Stack, useNavigation } from 'expo-router';
import { useCallback } from 'react';

// إضافة إعلان, إضافة خدمة and معاينة, full screen: a nested Stack keeps the
// office Tabs' floating bar off them (as (company)/(more)). They were tabs of
// the office group, so the bar showed over the form (owner).
export default function OfficeListingLayout() {
  const navigation = useNavigation();

  // QA (High): the Tabs kept this stack after the office left it, so a later
  // «إضافة خدمة» opened on top of an old «إضافة إعلان», and back (or the iOS
  // swipe) showed that form, past the package check. Leaving for another tab
  // now replaces this tab's route with a new one: the old stack unmounts, and
  // the next visit holds only the screen it opens. Leaving for a root screen
  // (/plans from the form) keeps it, so coming back still lands on the form.
  useFocusEffect(
    useCallback(
      () => () => {
        const tabs = navigation.getState();
        if (!tabs || tabs.type !== 'tab') return;
        const listing = tabs.routes.find((r) => r.name === '(listing)');
        if (!listing || tabs.routes[tabs.index]?.key === listing.key) return;
        const fresh = { name: listing.name, key: `${listing.name}-${Date.now()}` };
        const history = (tabs as { history?: { type: string; key: string }[] }).history;
        navigation.dispatch({
          ...CommonActions.reset({
            ...tabs,
            routes: tabs.routes.map((r) => (r.key === listing.key ? fresh : r)),
            ...(history ? { history: history.filter((h) => h.key !== listing.key) } : {}),
          } as Parameters<typeof CommonActions.reset>[0]),
          target: tabs.key,
        });
      },
      [navigation],
    ),
  );

  return <Stack screenOptions={{ headerShown: false }} />;
}
