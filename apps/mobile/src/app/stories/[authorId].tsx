import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useLocalSearchParams } from 'expo-router';

import StoryViewer from '@/features/stories/components/StoryViewer';

const SOURCES = ['feed', 'author', 'mine', 'archive', 'highlight'] as const;
type Source = (typeof SOURCES)[number];

/**
 * Full-screen stories viewer:
 * /stories/<authorId>?source=feed|author|mine|archive|highlight
 *   [&type=COMPANY|OFFICE] [&storyId=…] (archive) [&highlightId=…] (highlight)
 */
export default function StoryViewerRoute() {
  const { authorId, source, type, storyId, highlightId } = useLocalSearchParams<{
    authorId?: string;
    source?: string;
    type?: string;
    storyId?: string;
    highlightId?: string;
  }>();
  // Its own sheet host: the viewer is a full-screen native screen, and the
  // app's sheets (report, highlights, delete) would open behind it (QA)
  return (
    <BottomSheetModalProvider>
      <StoryViewer
      authorId={authorId ?? ''}
      source={SOURCES.includes(source as Source) ? (source as Source) : 'feed'}
      feedType={type === 'COMPANY' || type === 'OFFICE' ? type : undefined}
      storyId={storyId}
      highlightId={highlightId}
      />
    </BottomSheetModalProvider>
  );
}
