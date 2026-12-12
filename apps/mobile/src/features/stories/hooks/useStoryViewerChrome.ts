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
  // Each ref is its own top-level hook call: the React Compiler memoizes
  // object literals, and a hook inside one is skipped on later renders
  // («change in the order of Hooks»: the viewer crashed on opening)
  const report = useRef<BottomSheetModal>(null);
  const viewers = useRef<BottomSheetModal>(null);
  const deleteSheet = useRef<BottomSheetModal>(null);
  const own = useRef<BottomSheetModal>(null);
  const block = useRef<BottomSheetModal>(null);
  // Business Stories C2 «اطلب تفاصيل»
  const details = useRef<BottomSheetModal>(null);
  // Business Stories B2 «المصوّتون»
  const pollVoters = useRef<BottomSheetModal>(null);
  // Business Stories C3 «اسأل» and «أسئلة وأجوبة»
  const ask = useRef<BottomSheetModal>(null);
  const publicAnswers = useRef<BottomSheetModal>(null);
  // Business Stories B3 «حجز معاينة»
  const viewing = useRef<BottomSheetModal>(null);
  const sheets = { report, viewers, delete: deleteSheet, own, block, details, pollVoters, ask, publicAnswers, viewing };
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
