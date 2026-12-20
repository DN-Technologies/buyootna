import { t } from '@/shared/i18n';


// An ad was saved on the edit screen. The edit screen goes back to where it
// was opened from (an individual's «نشاطي», an office's ads), and the screen
// there says so: each screen that opens edits (useAdActions) listens.
// QA (High): saving went to the individual's «نشاطي» for every persona, so
// an office got the individual's tabs over its own screens.

type Listener = () => void;
const listeners = new Set<Listener>();

export const LISTING_UPDATED_MESSAGE = t('تم تحديث بيانات الإعلان بنجاح.');

/** Called once the edit is saved. */
export function notifyListingUpdated() {
  listeners.forEach((listener) => listener());
}

/** Calls `listener` on each save; returns the unsubscribe. */
export function onListingUpdated(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
