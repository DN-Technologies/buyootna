import { fireEvent, render, screen } from '@testing-library/react-native';

import ComposerPreview from '../components/composer/ComposerPreview';
import StudioArchiveGrid from '../studio/StudioArchiveGrid';
import type { AuthorStory } from '../types';

// Business Stories A1: the composer's «الجمهور» and private stories in the
// studio archive

jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('expo-video', () => ({ useVideoPlayer: jest.fn(), VideoView: 'VideoView' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const preview = (extra: Partial<Parameters<typeof ComposerPreview>[0]> = {}) => (
  <ComposerPreview
    media={{ kind: 'IMAGE', uri: 'file:///p.jpg', type: 'image/jpeg', sizeBytes: 10 }}
    canTrim={false}
    trim={{ startMs: 0, endMs: 0 }}
    onTrim={jest.fn()}
    muted={false}
    onToggleMuted={jest.fn()}
    caption=""
    onCaption={jest.fn()}
    linkedLabel={null}
    onLink={jest.fn()}
    onUnlink={jest.fn()}
    preparing={false}
    progress={null}
    onPublish={jest.fn()}
    onDiscard={jest.fn()}
    {...extra}
  />
);

describe('ComposerPreview «الجمهور»', () => {
  it('no button without the flag (no onAudience): today’s composer', async () => {
    await render(preview());
    expect(screen.queryByTestId('composer-audience')).toBeNull();
    expect(screen.queryByTestId('composer-audience-chip')).toBeNull();
  });

  it('everyone: the button only; a private choice adds its chip', async () => {
    const onAudience = jest.fn();
    await render(preview({ onAudience }));
    expect(screen.queryByTestId('composer-audience-chip')).toBeNull();
    await fireEvent.press(screen.getByTestId('composer-audience'));
    expect(onAudience).toHaveBeenCalled();

    await render(preview({ onAudience, audienceLabel: 'الجمهور: كل العملاء' }));
    expect(screen.getByText('الجمهور: كل العملاء')).toBeTruthy();
  });
});

const story = (id: string, audience?: AuthorStory['audience']) =>
  ({
    id,
    mediaType: 'IMAGE',
    mediaUrl: `https://s3/${id}.jpg`,
    posterUrl: null,
    urlExpiresAt: '2026-12-08T12:00:00.000Z',
    width: 1080,
    height: 1920,
    durationMs: null,
    caption: null,
    property: null,
    publishedAt: '2026-12-08T10:00:00.000Z',
    expiresAt: '2026-12-09T10:00:00.000Z',
    viewed: true,
    viewCount: 0,
    ...(audience ? { audience, audienceCount: 3 } : {}),
  }) as AuthorStory;

describe('StudioArchiveGrid: private stories', () => {
  it('marked with a lock, and not picked for a highlight', async () => {
    const onToggle = jest.fn();
    await render(
      <StudioArchiveGrid
        stories={[story('pub'), story('priv', 'SELECTED')]}
        identityId="me"
        selecting
        selected={[]}
        onToggle={onToggle}
      />,
    );
    expect(screen.getByTestId('studio-archive-private-priv')).toBeTruthy();
    expect(screen.queryByTestId('studio-archive-private-pub')).toBeNull();
    await fireEvent.press(screen.getByTestId('studio-archive-priv'));
    expect(onToggle).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('studio-archive-pub'));
    expect(onToggle).toHaveBeenCalledWith('pub');
  });

  it('still plays when not selecting', async () => {
    await render(
      <StudioArchiveGrid
        stories={[story('priv', 'ALL_CLIENTS')]}
        identityId="me"
        selecting={false}
        selected={[]}
        onToggle={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByTestId('studio-archive-priv'));
    expect(mockPush).toHaveBeenCalled();
  });
});
