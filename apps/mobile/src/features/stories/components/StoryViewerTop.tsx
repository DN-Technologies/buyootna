import { LinearGradient } from 'expo-linear-gradient';
import { type Animated, View } from 'react-native';

import EarlyAccessBadge from '@/features/business-stories/earlyAccess/EarlyAccessBadge';
import TemplateOverlay from '@/features/business-stories/templates/TemplateOverlay';

import type { StoryAuthorStories, ViewerStory } from '../types';
import StoryHeader from './StoryHeader';
import StoryProgressBars from './StoryProgressBars';

interface Props {
  author: StoryAuthorStories;
  story: ViewerStory;
  storyIndex: number;
  progress: Animated.Value;
  topInset: number;
  isMine: boolean;
  onClose: () => void;
  onAdd: () => void;
  // The trash on an own story
  onDelete: () => void;
  onOptions: () => void;
  // Where the ⋮ menu opens: just under ⋮
  onMenuTop: (top: number) => void;
}

/** The top of a story: its progress bars and the author's header. */
export default function StoryViewerTop({
  author,
  story,
  storyIndex,
  progress,
  topInset,
  isMine,
  onClose,
  onAdd,
  onDelete,
  onOptions,
  onMenuTop,
}: Props) {
  return (
    <LinearGradient
      colors={['rgba(0,0,0,0.55)', 'transparent']}
      pointerEvents="box-none"
      style={{ paddingTop: topInset + 8, paddingHorizontal: 12, paddingBottom: 24 }}
      // The menu opens just under ⋮ (the gradient's padding below)
      onLayout={(e) => onMenuTop(e.nativeEvent.layout.height - 16)}
    >
      <View className="gap-3" pointerEvents="box-none">
        <StoryProgressBars count={author.stories.length} current={storyIndex} progress={progress} />
        <StoryHeader
          author={author.author}
          publishedAt={story.publishedAt}
          onClose={onClose}
          own={isMine ? { onAdd, onDelete } : undefined}
          onOptions={onOptions}
        />
        <EarlyAccessBadge publicAt={story.publicAt} isMine={isMine} />
        {story.overlay ? (
          <TemplateOverlay
            overlay={story.overlay}
            price={story.property && !story.property.closed ? story.property.price : null}
          />
        ) : null}
      </View>
    </LinearGradient>
  );
}
