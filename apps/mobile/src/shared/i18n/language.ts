import { File, Paths } from 'expo-file-system';
import * as Updates from 'expo-updates';

export type Language = 'ar' | 'en';

// The first binary whose iOS side keeps a left-to-right layout
// (plugins/withRtlFlags.js). Older ones force RTL on every cold launch, so
// English is neither offered nor applied there.
export const ENGLISH_MIN_RUNTIME = [1, 9] as const;

const FILE_NAME = 'app-language';

/** Whether this binary can run in English. */
export function englishSupported(
  runtime: string | null | undefined = Updates.runtimeVersion,
  isDev: boolean = __DEV__,
): boolean {
  if (isDev) return true;
  const [major, minor] = (runtime ?? '').split('.').map(Number);
  if (!Number.isFinite(major) || !Number.isFinite(minor)) return false;
  const [minMajor, minMinor] = ENGLISH_MIN_RUNTIME;
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

// Read synchronously, so module-level text and the layout direction are right
// before the first paint. Arabic unless English was chosen: the phone's own
// language is not followed (owner, 2026-12-20).
function readSaved(): Language {
  try {
    if (!englishSupported()) return 'ar';
    const file = new File(Paths.document, FILE_NAME);
    return file.exists && file.textSync().trim() === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

/** The language this run of the app uses. Changing it restarts the app. */
export const language: Language = readSaved();

/** Saves the choice for the next start. Throws if it can't be written. */
export function saveLanguage(next: Language): void {
  const file = new File(Paths.document, FILE_NAME);
  if (!file.exists) file.create();
  file.write(next);
}
