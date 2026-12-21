import 'react-native-gesture-handler/jestSetup';

import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import BusinessProfileCard from '@/features/business-more/BusinessProfileCard';
import ClientOverviewCard from '@/features/company-clients/profile/ClientOverviewCard';
import AccountProfileHeaderCard from '@/features/individual/components/more/AccountProfileHeaderCard';
import CompanyHeaderCard from '@/shared/components/company/CompanyHeaderCard';
import OfficeHeaderCard from '@/shared/components/office/OfficeHeaderCard';

import ProfileHeaderCard from '../ProfileHeaderCard';
import ProfileListingsTab from '../ProfileListingsTab';
import ProfileReviewsTab from '../ProfileReviewsTab';

jest.mock('@/shared/components/media/ZoomableImage', () => {
  const { Text } = jest.requireActual('react-native');
  return function MockZoomableImage({ uri }: { uri: string }) {
    return <Text testID="zoomable-photo">{uri}</Text>;
  };
});
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/shared/hooks/properties/useFavorites', () => ({
  useFavorites: () => ({ favoritedIds: [], toggleFavorite: jest.fn() }),
}));
jest.mock('@/shared/hooks/useReviewReport', () => ({
  useReviewReport: () => ({ reportReview: jest.fn(), reportSheet: null }),
}));

const PHOTO = 'https://cdn/me.jpg';
type Ring = { hasUnseen: boolean; onPress: () => void };

const provider = { id: 'p1', name: 'التميز', rating: 0, reviewsCount: 0, servicesCount: 0 };
const company = (logoUrl?: string | null, logoRing?: Ring) => (
  <CompanyHeaderCard company={{ ...provider, projectsCount: 0, logoUrl } as never} logoRing={logoRing} />
);
const office = (logoUrl?: string | null, logoRing?: Ring) => (
  <OfficeHeaderCard office={{ ...provider, listingsCount: 0, logoUrl } as never} logoRing={logoRing} />
);
const person = (avatarUrl?: string | null) => (
  <ProfileHeaderCard
    propertiesCount={0}
    userProfile={
      { id: 'u1', name: 'سارة', avatarUrl, rating: 0, reviewsCount: 0, totalViews: 0,
        favoritesCount: 0, contactsCount: 0, presence: null, responseTime: null,
        role: 'INDIVIDUAL' } as never
    }
  />
);
const client = (avatarUrl?: string | null) => (
  <ClientOverviewCard
    isOffice={false}
    onChat={jest.fn()}
    client={
      { id: 'c1', name: 'محمد', avatarUrl, status: 'ACTIVE', requestsCount: 0, activeRequests: 0,
        completedRequests: 0, invoicesCount: 0, invoicesTotal: 0, isExternal: false,
        createdAt: '2026-10-15T10:00:00Z', lastDealtAt: null } as never
    }
  />
);
const account = (avatarUrl?: string | null) => (
  <AccountProfileHeaderCard avatarUrl={avatarUrl} displayName="سارة" contact="" typeLabel="فرد"
    onPressType={jest.fn()} onEditProfile={jest.fn()} />
);
const business = (avatarUrl?: string | null) => (
  <BusinessProfileCard type="OFFICE" avatarUrl={avatarUrl} displayName="التميز" accountTypeLabel="مكتب"
    onOpenAccountSelector={jest.fn()} onEditPress={jest.fn()} />
);

const cards: [string, (uri?: string | null) => ReactElement][] = [
  ['company profile', company],
  ['office profile', office],
  ["a person's profile", person],
  ["a client's profile", client],
  ['own card, individual', account],
  ['own card, business', business],
];

// Client: tapping a profile photo makes it large
describe.each(cards)('%s', (_name, card) => {
  it('opens its photo full screen, and closes', async () => {
    const screen = await render(card(PHOTO));
    expect(screen.queryByTestId('image-viewer')).toBeNull();
    const photo = screen.getByTestId('profile-photo-zoom');
    expect(photo.props.accessibilityRole).toBe('button');
    expect(photo.props.accessibilityLabel).toBe('تكبير الصورة');

    await fireEvent.press(photo);
    await fireEvent(screen.getByTestId('image-viewer-modal'), 'show');
    expect(screen.getByTestId('zoomable-photo')).toHaveTextContent(PHOTO);

    await fireEvent.press(screen.getByTestId('image-viewer-close'));
    expect(screen.queryByTestId('image-viewer')).toBeNull();
  });

  it.each([null, undefined, '', 'https://via.placeholder.com/150'])(
    'no real photo (%s): nothing to tap',
    async (uri) => {
      const screen = await render(card(uri));
      expect(screen.queryByTestId('profile-photo-zoom')).toBeNull();
      expect(screen.queryByLabelText('تكبير الصورة')).toBeNull();
    },
  );
});

describe.each([
  ['company', company],
  ['office', office],
])('%s logo and its stories', (_name, card) => {
  it('with a ring the tap plays the stories, not the viewer', async () => {
    const onPress = jest.fn();
    const screen = await render(card(PHOTO, { hasUnseen: true, onPress }));
    expect(screen.queryByTestId('profile-photo-zoom')).toBeNull();
    expect(screen.getByTestId('profile-logo').props.accessible).toBe(true);
    await fireEvent.press(screen.getByTestId('profile-logo'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('image-viewer')).toBeNull();
  });

  // A button inside an accessible view can't be reached by a screen reader
  it('without one the badge leaves the button to the photo', async () => {
    const screen = await render(card(PHOTO));
    expect(screen.getByTestId('profile-logo').props.accessible).toBe(false);
  });

  it('stories that load while the photo is open leave it open', async () => {
    const screen = await render(card(PHOTO));
    await fireEvent.press(screen.getByTestId('profile-photo-zoom'));
    await screen.rerender(card(PHOTO, { hasUnseen: true, onPress: jest.fn() }));
    expect(screen.getByTestId('image-viewer')).toBeTruthy();
  });
});

// The person's page passes a new renderHeader on every render
it.each([
  ['listings', () => (
    <ProfileListingsTab properties={[]} viewMode="card" renderHeader={() => person(PHOTO)} />
  )],
  ['reviews', () => (
    <ProfileReviewsTab reviews={[]} renderHeader={() => person(PHOTO)}
      onToggleLike={jest.fn()} onToggleDislike={jest.fn()} />
  )],
])('%s tab: the open photo survives the page redrawing', async (_name, tab) => {
  const screen = await render(tab());
  await fireEvent.press(screen.getByTestId('profile-photo-zoom'));
  await screen.rerender(tab());
  expect(screen.getByTestId('image-viewer')).toBeTruthy();
});
