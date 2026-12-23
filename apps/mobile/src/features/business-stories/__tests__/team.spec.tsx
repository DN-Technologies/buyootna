/* eslint-disable @typescript-eslint/no-require-imports */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import type { ReactNode } from 'react';

import { showAlert } from '@/shared/utils/alert';

import MembershipsScreen from '../team/MembershipsScreen';
import { postTeamStory } from '../team/teamPost';
import TeamScreen from '../team/TeamScreen';

// Business Stories F1 «فريق العمل»
jest.mock('react-native-safe-area-context', () => {
  const { View: V } = require('react-native');
  return { SafeAreaView: V, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('expo-image', () => {
  const { View: V } = require('react-native');
  return { Image: V };
});
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) =>
    pick({ user: { id: 'u1' }, activeIdentity: { id: 'biz', type: 'OFFICE' } }),
}));
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  downloadAsync: jest.fn(),
  getInfoAsync: jest.fn(),
  createUploadTask: jest.fn(),
  FileSystemUploadType: { BINARY_CONTENT: 0 },
}));
jest.mock('@/features/stories/storyPhotoShrink', () => ({
  shrinkStoryPhoto: jest.fn((uri: string) => Promise.resolve({ uri: `${uri}.jpg`, sizeBytes: 200_000, type: 'image/jpeg' })),
}));
const mockTeam = {
  get: jest.fn(),
  invite: jest.fn(),
  changeRole: jest.fn(),
  remove: jest.fn(),
  memberships: jest.fn(),
  accept: jest.fn(),
  decline: jest.fn(),
  leave: jest.fn(),
  upload: jest.fn(),
  publish: jest.fn(),
};
jest.mock('@/shared/api/team.service', () => ({
  get teamService() {
    return mockTeam;
  },
}));
const mockStories = { uploadToSlot: jest.fn() };
jest.mock('@/shared/api/stories.service', () => ({
  get storiesService() {
    return mockStories;
  },
}));

const alert = showAlert as jest.Mock;
const member = (over = {}) => ({
  id: 'm1',
  role: 'MANAGER',
  status: 'ACTIVE',
  name: 'أحمد',
  phone: '+965 •••• 11',
  joinedAt: '2026-12-20T00:00:00.000Z',
  storiesPublished: 3,
  ...over,
});
const membership = (over = {}) => ({
  id: 'ms1',
  status: 'ACTIVE',
  role: 'MANAGER',
  business: { id: 'biz-1', type: 'OFFICE', name: 'مكتب النخبة', logoUrl: null },
  ...over,
});

async function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockTeam.get.mockResolvedValue({ members: [member(), member({ id: 'm2', status: 'INVITED', name: null, phone: '+965 •••• 88', role: 'EDITOR' })], events: [] });
  mockTeam.invite.mockResolvedValue({ sent: true });
  mockTeam.memberships.mockResolvedValue([membership()]);
  mockTeam.upload.mockResolvedValue({ storyId: 's1', media: { method: 'PUT', url: 'https://s3/s1', headers: {} } });
  mockTeam.publish.mockResolvedValue({ id: 's1' });
  mockStories.uploadToSlot.mockResolvedValue(200);
});

describe("the owner's team", () => {
  it('lists members: a pending invite shows the masked number', async () => {
    await wrap(<TeamScreen />);
    expect(await screen.findByText('أحمد')).toBeTruthy();
    expect(screen.getByText('+965 •••• 88')).toBeTruthy();
    expect(screen.getByText('دعوة بانتظار القبول')).toBeTruthy();
  });

  it('invites by phone with a role; the answer never says whether the number has an account', async () => {
    await wrap(<TeamScreen />);
    await fireEvent.changeText(await screen.findByTestId('team-phone'), '99998888');
    await fireEvent.press(screen.getByTestId('team-invite-role-EDITOR'));
    await fireEvent.press(screen.getByTestId('team-invite'));
    await waitFor(() => expect(mockTeam.invite).toHaveBeenCalledWith('99998888', 'EDITOR'));
    expect(alert).toHaveBeenCalledWith('تم', 'إذا كان للرقم حساب في بيوتنا فستصله الدعوة');
  });

  it('removing asks first, then removes', async () => {
    mockTeam.remove.mockResolvedValue({ members: [], events: [] });
    await wrap(<TeamScreen />);
    await fireEvent.press(await screen.findByTestId('team-remove-m1'));
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find((b) => b.text === 'إزالة')?.onPress?.();
    await waitFor(() => expect(mockTeam.remove).toHaveBeenCalledWith('m1'));
  });

  it('changes a role', async () => {
    mockTeam.changeRole.mockResolvedValue({ members: [member({ role: 'EDITOR' })], events: [] });
    await wrap(<TeamScreen />);
    await fireEvent.press(await screen.findByTestId('team-role-m1-EDITOR'));
    await waitFor(() => expect(mockTeam.changeRole).toHaveBeenCalledWith('m1', 'EDITOR'));
  });
});

describe("the member's teams", () => {
  it('an invite: accept or decline', async () => {
    mockTeam.memberships.mockResolvedValue([membership({ status: 'INVITED', role: 'EDITOR' })]);
    mockTeam.accept.mockResolvedValue([membership({ role: 'EDITOR' })]);
    await wrap(<MembershipsScreen />);
    expect(await screen.findByText('دعوة لتكون محرر')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('membership-accept-ms1'));
    await waitFor(() => expect(mockTeam.accept).toHaveBeenCalledWith('ms1'));
  });

  it('a manager posts a photo story for the business', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///p.jpg', width: 1080, height: 1920 }],
    });
    await wrap(<MembershipsScreen />);
    await fireEvent.press(await screen.findByTestId('membership-pick-ms1'));
    await fireEvent.changeText(await screen.findByTestId('membership-caption-ms1'), 'شقة جديدة');
    await fireEvent.press(screen.getByTestId('membership-publish-ms1'));
    await waitFor(() => expect(mockTeam.publish).toHaveBeenCalledWith('biz-1', 's1', 'شقة جديدة'));
    expect(mockTeam.upload).toHaveBeenCalledWith('biz-1', { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 200_000 });
    expect(alert).toHaveBeenCalledWith('تم النشر', 'نُشرت قصتك باسم «مكتب النخبة»');
  });

  it('an editor cannot post yet; anyone can leave', async () => {
    mockTeam.memberships.mockResolvedValue([membership({ role: 'EDITOR' })]);
    await wrap(<MembershipsScreen />);
    await screen.findByTestId('membership-leave-ms1');
    expect(screen.queryByTestId('membership-pick-ms1')).toBeNull();
  });
});

describe('postTeamStory', () => {
  it('a failed upload is retried once, then nothing is published', async () => {
    mockStories.uploadToSlot.mockResolvedValue(500);
    await expect(postTeamStory({ businessId: 'biz-1', asset: { uri: 'file:///p.jpg' } })).rejects.toThrow('upload 500');
    expect(mockStories.uploadToSlot).toHaveBeenCalledTimes(2);
    expect(mockTeam.publish).not.toHaveBeenCalled();
  });
});
