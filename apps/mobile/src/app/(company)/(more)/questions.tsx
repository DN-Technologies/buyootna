import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import { QuestionsScreen } from '@/features/business-stories/questions';

// Business Stories C3 «الأسئلة»: questions on the company's or office's
// stories. Its own sheet host: it also opens over the full-screen story
// viewer (the author's «الأسئلة» pill), where the root one draws behind
export default function QuestionsRoute() {
  return (
    <BottomSheetModalProvider>
      <QuestionsScreen />
    </BottomSheetModalProvider>
  );
}
