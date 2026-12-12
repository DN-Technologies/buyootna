import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import StoryComposer from '@/features/stories/components/StoryComposer';

/** Posting a story: /stories/new */
export default function NewStoryRoute() {
  // Its own sheet host, as the viewer: the composer is a full-screen native
  // screen, and «ربط بإعلان» / «الجمهور» would otherwise open behind it
  return (
    <BottomSheetModalProvider>
      <StoryComposer />
    </BottomSheetModalProvider>
  );
}
