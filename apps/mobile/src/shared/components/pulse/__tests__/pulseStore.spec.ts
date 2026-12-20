import type { PulseItem } from '@/shared/api/pulse.service';

import { usePulseStore } from '../pulseStore';

const mockGetMine = jest.fn();
jest.mock('@/shared/api/pulse.service', () => ({
  pulseService: { getMine: () => mockGetMine() },
}));

const story: PulseItem = { kind: 'myStory', count: 3, refId: 'a', tone: 'gold' };
const state = () => usePulseStore.getState();

describe('pulseStore', () => {
  beforeEach(() => {
    state().clear();
    mockGetMine.mockReset();
  });

  it('loads one profile at a time; another starts empty and loading', async () => {
    mockGetMine.mockResolvedValue([story]);
    await state().load('a');
    expect(state()).toMatchObject({ identityId: 'a', status: 'ready', items: [story] });

    let answer: (items: PulseItem[]) => void = () => {};
    mockGetMine.mockReturnValue(new Promise((r) => (answer = r)));
    const loading = state().load('b');
    expect(state()).toMatchObject({ identityId: 'b', status: 'loading', items: [] });
    answer([]);
    await loading;
    expect(state()).toMatchObject({ identityId: 'b', status: 'ready', items: [] });
  });

  it('a reload keeps what it has, even if it fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetMine.mockResolvedValue([story]);
    await state().load('a');
    mockGetMine.mockRejectedValue(new Error('offline'));
    await state().load('a');
    expect(state()).toMatchObject({ status: 'ready', items: [story] });

    // A first load that fails says so
    await state().load('b');
    expect(state()).toMatchObject({ identityId: 'b', status: 'error', items: [] });
    warn.mockRestore();
  });

  it("an older answer doesn't overwrite a newer one, nor a cleared store", async () => {
    let first: (items: PulseItem[]) => void = () => {};
    mockGetMine.mockReturnValueOnce(new Promise((r) => (first = r)));
    const a = state().load('a');
    state().clear();
    first([story]);
    await a;
    expect(state()).toMatchObject({ identityId: null, status: 'idle', items: [] });
  });
});
