import { fireEvent, render, screen } from '@testing-library/react-native';

import StoryFooter from '../components/StoryFooter';
import { storyCardFacts } from '../components/StoryPropertyCard';
import type { StoryPropertyLink, ViewerStory } from '../types';

let mockFlagOn = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'business-stories' && mockFlagOn,
}));
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});

const link: StoryPropertyLink = {
  id: 'p1',
  type: 'SALE',
  category: 'APARTMENT',
  location: 'حولي',
  coverUrl: null,
};
const card: StoryPropertyLink = {
  ...link,
  price: 85000,
  areaSize: 120.4,
  beds: 3,
  baths: 1,
};

const story = (property: StoryPropertyLink | null): ViewerStory => ({
  id: 's1',
  mediaType: 'IMAGE',
  mediaUrl: 'https://s3/x.jpg',
  posterUrl: null,
  urlExpiresAt: '2026-12-08T12:00:00.000Z',
  width: 1080,
  height: 1920,
  durationMs: null,
  caption: null,
  property,
  publishedAt: '2026-12-08T10:00:00.000Z',
  expiresAt: '2026-12-09T10:00:00.000Z',
  viewed: false,
});

async function renderFooter(property: StoryPropertyLink | null) {
  const onOpenProperty = jest.fn();
  await render(
    <StoryFooter
      story={story(property)}
      onOpenProperty={onOpenProperty}
      onReply={jest.fn()}
      replying={false}
    />,
  );
  return { onOpenProperty };
}

describe('StoryFooter listing (Business Stories B1)', () => {
  afterEach(() => {
    mockFlagOn = false;
  });

  it('keeps today’s pill while the flag is off, even with card fields', async () => {
    await renderFooter(card);
    expect(screen.getByTestId('story-open-property')).toBeTruthy();
    expect(screen.queryByTestId('story-property-card')).toBeNull();
  });

  it('shows the card with price and facts while the flag is on', async () => {
    mockFlagOn = true;
    const { onOpenProperty } = await renderFooter(card);
    expect(screen.queryByTestId('story-open-property')).toBeNull();
    expect(screen.getByTestId('story-property-price').props.children).toEqual([
      '85,000',
      ' د.ك',
    ]);
    expect(screen.getByText('شقة للبيع · حولي')).toBeTruthy();
    expect(screen.getByText('120 م² · 3 غرف · 1 حمام')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-property-card'));
    expect(onOpenProperty).toHaveBeenCalledWith('p1');
  });

  it('falls back to the pill when the server sent no card fields', async () => {
    mockFlagOn = true;
    await renderFooter(link);
    expect(screen.getByTestId('story-open-property')).toBeTruthy();
    expect(screen.queryByTestId('story-property-card')).toBeNull();
  });

  it('shows «السعر غير معلن» and only the facts the listing has', async () => {
    mockFlagOn = true;
    await renderFooter({ ...card, price: null, areaSize: null, baths: null });
    expect(screen.getByText('السعر غير معلن')).toBeTruthy();
    expect(screen.getByText('3 غرف')).toBeTruthy();
  });

  it('shows no listing when the story has none', async () => {
    mockFlagOn = true;
    await renderFooter(null);
    expect(screen.queryByTestId('story-property-card')).toBeNull();
    expect(screen.queryByTestId('story-open-property')).toBeNull();
  });
});

describe('StoryFooter, the author’s own private story (Business Stories A1)', () => {
  const own = (privateCount?: number) => ({
    viewCount: 2,
    onViewers: jest.fn(),
    onShare: jest.fn(),
    privateCount,
  });

  it('shows «خاصة · n» with how many it was published for', async () => {
    await render(
      <StoryFooter
        story={story(null)}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        own={own(4)}
      />,
    );
    expect(screen.getByTestId('story-private')).toBeTruthy();
    expect(screen.getByText('خاصة · 4')).toBeTruthy();
  });

  it('nothing for a story for everyone', async () => {
    await render(
      <StoryFooter
        story={story(null)}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        own={own()}
      />,
    );
    expect(screen.queryByTestId('story-private')).toBeNull();
  });
});

describe('storyCardFacts', () => {
  it('uses singular words for one room and one bathroom', async () => {
    expect(storyCardFacts({ ...link, beds: 1, baths: 2 })).toEqual([
      '1 غرفة',
      '2 حمامات',
    ]);
  });
});

describe('StoryFooter: a closed listing (Business Stories B6)', () => {
  beforeEach(() => {
    mockFlagOn = true;
  });
  afterEach(() => {
    mockFlagOn = false;
  });

  it.each([
    ['SOLD', 'تم البيع'],
    ['RENTED', 'تم التأجير'],
    ['EXCHANGED', 'تمت المبادلة'],
    ['UNAVAILABLE', 'غير متاح'],
  ] as const)('%s: «%s» for the price, nothing to open, ask or book', async (closed, label) => {
    const onOpenProperty = jest.fn();
    await render(
      <StoryFooter
        story={story({ ...link, closed })}
        onOpenProperty={onOpenProperty}
        onReply={jest.fn()}
        replying={false}
        onRequestDetails={jest.fn()}
        onBookViewing={jest.fn()}
        interest={{ on: false, onToggle: jest.fn() }}
      />,
    );
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.queryByText('السعر غير معلن')).toBeNull();
    expect(screen.queryByTestId('story-request-details')).toBeNull();
    expect(screen.queryByTestId('story-book-viewing')).toBeNull();
    expect(screen.queryByTestId('story-interest')).toBeNull();
    await fireEvent.press(screen.getByTestId('story-property-card'));
    expect(onOpenProperty).not.toHaveBeenCalled();
    // The business can still be written to
    expect(screen.getByTestId('story-reply')).toBeTruthy();
  });
});

describe('StoryFooter: a price drop (Business Stories B5)', () => {
  beforeEach(() => {
    mockFlagOn = true;
  });
  afterEach(() => {
    mockFlagOn = false;
  });

  it('shows the old price struck through and the percent off', async () => {
    await renderFooter({ ...card, oldPrice: 100000 });
    expect(screen.getByText('85,000 د.ك')).toBeTruthy();
    expect(screen.getByTestId('story-property-old-price')).toHaveTextContent('100,000');
    expect(screen.getByTestId('story-property-off')).toHaveTextContent('-15%');
  });

  it.each([undefined, 85000, 80000])('old price %p: nothing to show', async (oldPrice) => {
    await renderFooter({ ...card, oldPrice });
    expect(screen.queryByTestId('story-property-old-price')).toBeNull();
    expect(screen.queryByTestId('story-property-off')).toBeNull();
  });
});
