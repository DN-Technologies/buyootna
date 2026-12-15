import { useStoriesOpenedStore } from '../storiesOpenedStore';

const storage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(storage[k] ?? null)),
    setItem: jest.fn((k: string, v: string) => {
      storage[k] = v;
      return Promise.resolve();
    }),
  },
}));
jest.mock('@/shared/store/installStorage', () => ({ hasInstallStorage: () => true }));

const reset = () => useStoriesOpenedStore.setState({ openedAt: {}, loaded: false });

describe('useStoriesOpenedStore', () => {
  beforeEach(() => {
    for (const k of Object.keys(storage)) delete storage[k];
    reset();
  });

  it('keeps each profile apart, and only moves forward', () => {
    const { markOpened } = useStoriesOpenedStore.getState();
    markOpened('a', '2026-12-15T10:00:00Z');
    markOpened('b', '2026-12-15T08:00:00Z');
    // A stale list doesn't bring older stories back
    markOpened('a', '2026-12-15T09:00:00Z');
    expect(useStoriesOpenedStore.getState().openedAt).toEqual({
      a: '2026-12-15T10:00:00Z',
      b: '2026-12-15T08:00:00Z',
    });
  });

  it('is kept on the phone across launches', async () => {
    useStoriesOpenedStore.getState().markOpened('a', '2026-12-15T10:00:00Z');
    reset();
    await useStoriesOpenedStore.getState().load();
    expect(useStoriesOpenedStore.getState()).toMatchObject({
      loaded: true,
      openedAt: { a: '2026-12-15T10:00:00Z' },
    });
  });
});
