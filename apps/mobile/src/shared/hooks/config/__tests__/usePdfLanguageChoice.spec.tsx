import { act, renderHook } from '@testing-library/react-native';

import { savePdfLanguageChoice } from '@/shared/i18n/pdfLanguage';
import { showAlert } from '@/shared/utils/alert';

import { usePdfLanguageChoice } from '../usePdfLanguageChoice';

const mockSaved = { value: 'app' as 'app' | 'ar' | 'en', fail: false };
jest.mock('@/shared/i18n/pdfLanguage', () => ({
  pdfLanguageChoice: () => mockSaved.value,
  savePdfLanguageChoice: jest.fn((next: 'app' | 'ar' | 'en') => {
    if (mockSaved.fail) throw new Error('disk');
    mockSaved.value = next;
  }),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const alertMock = showAlert as jest.Mock;

describe('usePdfLanguageChoice', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSaved.value = 'app';
    mockSaved.fail = false;
  });

  it("follows the app's language by default", async () => {
    const { result } = await renderHook(() => usePdfLanguageChoice());
    expect(result.current.label).toBe('لغة الفواتير: لغة التطبيق');
  });

  it('offers the app language, Arabic and English, and keeps the pick', async () => {
    const { result } = await renderHook(() => usePdfLanguageChoice());
    result.current.choose();
    const buttons = alertMock.mock.calls[0][2];
    expect(buttons.map((b: { text: string }) => b.text)).toEqual([
      'لغة التطبيق',
      'العربية',
      'English',
      'إلغاء',
    ]);
    await act(async () => buttons[2].onPress());
    expect(savePdfLanguageChoice).toHaveBeenCalledWith('en');
    expect(result.current.label).toBe('لغة الفواتير: English');
  });

  it('says so when the choice could not be saved', async () => {
    mockSaved.fail = true;
    const { result } = await renderHook(() => usePdfLanguageChoice());
    result.current.choose();
    await act(async () => alertMock.mock.calls[0][2][1].onPress());
    expect(alertMock).toHaveBeenLastCalledWith('تعذر حفظ لغة الفواتير', expect.any(String));
    expect(result.current.choice).toBe('app');
  });
});
