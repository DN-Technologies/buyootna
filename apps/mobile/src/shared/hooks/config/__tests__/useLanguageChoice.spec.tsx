import { renderHook } from '@testing-library/react-native';

import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { showAlert } from '@/shared/utils/alert';
import { switchLanguage } from '@/shared/utils/rtl';

import { useLanguageChoice } from '../useLanguageChoice';

const mockState = { isEnglish: false, busy: false };
jest.mock('@/shared/i18n', () => ({
  // The real text, in Arabic
  t: jest.requireActual('@/shared/i18n').t,
  get isEnglish() {
    return mockState.isEnglish;
  },
}));
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/rtl', () => ({ switchLanguage: jest.fn(async () => {}) }));
jest.mock('@/features/stories/storyUploadStore', () => ({
  storyPostBusy: () => mockState.busy,
  useStoryUploadStore: { getState: () => ({ post: null }) },
}));

const flag = useFeatureFlag as jest.Mock;
const alertMock = showAlert as jest.Mock;

async function confirmChange() {
  const { result } = await renderHook(() => useLanguageChoice());
  result.current.choose();
  const buttons = alertMock.mock.calls[0][2];
  buttons[1].onPress();
  await Promise.resolve();
  await Promise.resolve();
}

describe('useLanguageChoice', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.isEnglish = false;
    mockState.busy = false;
    flag.mockReturnValue(true);
  });

  it('is hidden in Arabic while the flag is off', async () => {
    flag.mockReturnValue(false);
    const { result } = await renderHook(() => useLanguageChoice());
    expect(result.current.visible).toBe(false);
  });

  it('offers English with the flag on', async () => {
    const { result } = await renderHook(() => useLanguageChoice());
    expect(result.current).toMatchObject({ visible: true, label: 'English' });
  });

  it('keeps the way back to Arabic with the flag off', async () => {
    flag.mockReturnValue(false);
    mockState.isEnglish = true;
    const { result } = await renderHook(() => useLanguageChoice());
    expect(result.current).toMatchObject({ visible: true, label: 'العربية' });
  });

  it('switches only once confirmed', async () => {
    const { result } = await renderHook(() => useLanguageChoice());
    result.current.choose();
    expect(switchLanguage).not.toHaveBeenCalled();
    alertMock.mockClear();
    await confirmChange();
    expect(switchLanguage).toHaveBeenCalledWith('en');
  });

  it("doesn't restart under a story being posted", async () => {
    mockState.busy = true;
    await confirmChange();
    expect(switchLanguage).not.toHaveBeenCalled();
    expect(alertMock).toHaveBeenCalledTimes(2);
  });

  it('says so when the switch fails', async () => {
    (switchLanguage as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await confirmChange();
    expect(alertMock).toHaveBeenLastCalledWith('تعذر تغيير اللغة', 'يرجى المحاولة مرة أخرى.');
  });
});
