import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useCallback, useRef, useState } from 'react';

export type SheetRef = React.RefObject<BottomSheetModal | null>;

/**
 * What the story viewer shows around the story: its sheets, the ⋮ menu
 * (the WhatsApp-style one under the header: the app's alert opened behind
 * the full-screen story, QA), the toast, and the states that pause the
 * story (a held finger, an open sheet).
 */
export function useStoryViewerChrome() {
  const sheets = {
    report: useRef<BottomSheetModal>(null),
    viewers: useRef<BottomSheetModal>(null),
    delete: useRef<BottomSheetModal>(null),
    own: useRef<BottomSheetModal>(null),
    block: useRef<BottomSheetModal>(null),
    // Business Stories C2 «اطلب تفاصيل»
    details: useRef<BottomSheetModal>(null),
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const [holding, setHolding] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [viewersFor, setViewersFor] = useState<string | null>(null);

  // A sheet opened from the menu keeps the story paused until it closes
  const openSheet = (sheet: SheetRef) => {
    setSheetOpen(true);
    sheet.current?.present();
  };

  return {
    sheets,
    openSheet,
    menuOpen,
    setMenuOpen,
    closeMenu,
    menuTop,
    setMenuTop,
    toast,
    setToast,
    hideToast,
    holding,
    setHolding,
    sheetOpen,
    setSheetOpen,
    viewersFor,
    setViewersFor,
  };
}

export type StoryViewerChrome = ReturnType<typeof useStoryViewerChrome>;
