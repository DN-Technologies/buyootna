import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import CollectionComposerScreen from '@/features/business-stories/collections/CollectionComposerScreen';

/** Business Stories F5 «مجموعة قصص»: /stories/collection */
export default function StoryCollectionRoute() {
  // Its own sheet host, as /stories/new: «الجمهور» and «ضمن حملة»
  return (
    <BottomSheetModalProvider>
      <CollectionComposerScreen />
    </BottomSheetModalProvider>
  );
}
