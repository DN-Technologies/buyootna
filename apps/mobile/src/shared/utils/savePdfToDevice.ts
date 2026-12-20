import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

/**
 * Invoice "download".
 * - Android: the PDF is written into a folder the user picks (e.g.
 *   Downloads), asked for once per app session.
 * - iPhone: iOS's own sheet with the PDF, named «فاتورة-INV-12.pdf», where
 *   «حفظ في الملفات» saves it. Writing into a folder picked in Files opened
 *   the picker but saved nothing (owner): iOS grants the folder, and the
 *   write is checked on the new file. A real «حفظ» dialog in Files (no
 *   share sheet) needs a native module, i.e. the next app build.
 */
let sessionDirectory: Directory | null = null;

// 'shared': iOS's sheet was shown; the user saves from it (no "saved" alert)
export type SaveResult = 'saved' | 'cancelled' | 'shared';

// «فاتورة-INV-12.pdf», or «فاتورة-INV-12 (2).pdf» if that name is taken
function availableName(directory: Directory, fileName: string): string {
  let taken: Set<string>;
  try {
    taken = new Set(directory.list().map((entry) => entry.name));
  } catch {
    return fileName;
  }
  if (!taken.has(fileName)) return fileName;
  const base = fileName.replace(/\.pdf$/i, '');
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base} (${n}).pdf`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}.pdf`;
}

function writeInto(directory: Directory, fileName: string, bytes: Uint8Array) {
  const target = directory.createFile(
    availableName(directory, fileName),
    'application/pdf',
  );
  target.write(bytes);
}

/** Saves a PDF made from `html` as `fileName`; 'cancelled' if no folder was picked. */
export async function savePdfToDevice(
  html: string,
  fileName: string,
  // The page in points (the invoice design's A4 / short page); default Letter
  page?: { width: number; height: number },
): Promise<SaveResult> {
  const { uri } = await Print.printToFileAsync({ html, ...page });
  const bytes = await new File(uri).bytes();

  if (Platform.OS === 'ios') return shareOnIos(fileName, bytes);

  if (sessionDirectory) {
    try {
      writeInto(sessionDirectory, fileName, bytes);
      return 'saved';
    } catch {
      // Access ended (or the folder is gone): ask again
      sessionDirectory = null;
    }
  }

  let directory: Directory;
  try {
    directory = new Directory((await Directory.pickDirectoryAsync()).uri);
  } catch {
    return 'cancelled';
  }
  writeInto(directory, fileName, bytes);
  sessionDirectory = directory;
  return 'saved';
}

// The PDF under its own name (print gives it a random one), then the sheet
async function shareOnIos(
  fileName: string,
  bytes: Uint8Array,
): Promise<SaveResult> {
  const named = new File(Paths.cache, fileName);
  if (named.exists) named.delete();
  named.create();
  named.write(bytes);
  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: fileName,
  });
  return 'shared';
}

/**
 * The PDF in the system share sheet (WhatsApp, mail…), under its own name.
 * Used after issuing an invoice: the owner wanted the invoice itself shared,
 * not a text summary.
 */
export async function sharePdf(
  html: string,
  fileName: string,
  page?: { width: number; height: number },
): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, ...page });
  const bytes = await new File(uri).bytes();
  const named = new File(Paths.cache, fileName);
  if (named.exists) named.delete();
  named.create();
  named.write(bytes);
  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: fileName,
  });
}

/** Tells the user where it went (QA expected a "download complete" message). */
export function confirmPdfSaved(what: 'الفاتورة' | 'كشف الفواتير') {
  showAlert(
    t('تم التحميل'),
    what === 'الفاتورة' // i18n-ok: which file, not shown
      ? t('تم حفظ الفاتورة في المجلد الذي اخترته.')
      : t('تم حفظ كشف الفواتير في المجلد الذي اخترته.'),
  );
}

/** For tests: forget the session's folder. */
export function resetSavedPdfDirectory() {
  sessionDirectory = null;
}
