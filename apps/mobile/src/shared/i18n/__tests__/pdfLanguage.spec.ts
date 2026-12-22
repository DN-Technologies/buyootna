// Settings › «لغة الفواتير»: saved in its own file, apart from the app's language
import { pdfLanguage, pdfLanguageChoice, savePdfLanguageChoice } from '../pdfLanguage';

const mockFiles = new Map<string, string>();

jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc' },
  File: jest.fn().mockImplementation((_dir: string, name: string) => ({
    get exists() {
      return mockFiles.has(name);
    },
    textSync: () => mockFiles.get(name) ?? '',
    create: () => mockFiles.set(name, ''),
    write: (text: string) => mockFiles.set(name, text),
  })),
}));
jest.mock('expo-updates', () => ({ runtimeVersion: '1.9.0' }));

describe('PDF language', () => {
  beforeEach(() => mockFiles.clear());

  it("follows the app's language until one is chosen", () => {
    expect(pdfLanguageChoice()).toBe('app');
    expect(pdfLanguage()).toBe('ar');
  });

  it('keeps a chosen language, without a restart', () => {
    savePdfLanguageChoice('en');
    expect(pdfLanguageChoice()).toBe('en');
    expect(pdfLanguage()).toBe('en');
    savePdfLanguageChoice('ar');
    expect(pdfLanguage()).toBe('ar');
    savePdfLanguageChoice('app');
    expect(pdfLanguageChoice()).toBe('app');
  });

  it('reads anything else as the app language', () => {
    mockFiles.set('pdf-language', 'fr');
    expect(pdfLanguageChoice()).toBe('app');
  });
});
