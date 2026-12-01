import { latinDigits } from '@/shared/utils/latinDigits';

// Owner: numbers in English digits whatever the keyboard typed
describe('latinDigits', () => {
  it('turns Arabic-Indic and Persian digits into 0-9', () => {
    expect(latinDigits('١٥٠٠')).toBe('1500');
    expect(latinDigits('۱۲۳')).toBe('123');
    expect(latinDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('leaves everything else as it is', () => {
    expect(latinDigits('فيلا 12 - ب')).toBe('فيلا 12 - ب');
    expect(latinDigits('')).toBe('');
    expect(latinDigits(null)).toBeNull();
    expect(latinDigits(undefined)).toBeUndefined();
  });
});
