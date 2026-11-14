import { Stack } from 'expo-router';

// إضافة إعلان and its معاينة, full screen: a nested Stack keeps the office
// Tabs' floating bar off them (as (company)/(more)). They were tabs of the
// office group, so the bar showed over the form (owner).
export default function OfficeListingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
