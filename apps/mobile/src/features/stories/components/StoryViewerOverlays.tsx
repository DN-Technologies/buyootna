import { WarningTriangleIcon } from '@/assets/icons/activity';
import DetailsRequestSheet from '@/features/business-stories/details/DetailsRequestSheet';
import PollVotersSheet from '@/features/business-stories/polls/PollVotersSheet';
import AskSheet from '@/features/business-stories/questions/AskSheet';
import PublicAnswersSheet from '@/features/business-stories/questions/PublicAnswersSheet';
import ViewingSheet from '@/features/business-stories/viewings/ViewingSheet';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import { BLOCK_CONSEQUENCES } from '@/shared/hooks/blocks/useBlocks';
import { t } from '@/shared/i18n';

import type { StoryViewerBusiness } from '../hooks/useStoryViewerBusiness';
import type { StoryViewerChrome } from '../hooks/useStoryViewerChrome';
import type { StoryAuthorStories, ViewerStory } from '../types';
import OwnStoryOptionsSheet from './OwnStoryOptionsSheet';
import StoryOptionsMenu, { type StoryMenuItem } from './StoryOptionsMenu';
import StoryToast from './StoryToast';
import StoryViewerSheets from './StoryViewerSheets';

interface Props {
  chrome: StoryViewerChrome;
  business: StoryViewerBusiness;
  author: StoryAuthorStories;
  story: ViewerStory;
  isMine: boolean;
  menuItems: StoryMenuItem[];
  bottomInset: number;
  // Played from one of the author's own highlights
  inOwnHighlight: boolean;
  onBlock: () => void;
  onDelete: () => void;
  onReport: (reason: string, description?: string) => void;
  onRemoveFromHighlight: () => void;
}

/**
 * Everything the viewer opens over the story: the ⋮ menu, the toast, and
 * its sheets (viewers, delete, report, block, highlights, «اطلب تفاصيل»,
 * «المصوّتون»).
 * Each one closing lets the story play on.
 */
export default function StoryViewerOverlays({
  chrome,
  business,
  author,
  story,
  isMine,
  menuItems,
  bottomInset,
  inOwnHighlight,
  onBlock,
  onDelete,
  onReport,
  onRemoveFromHighlight,
}: Props) {
  const { sheets, setSheetOpen } = chrome;
  return (
    <>
      <StoryOptionsMenu
        visible={chrome.menuOpen}
        top={chrome.menuTop}
        items={menuItems}
        onClose={chrome.closeMenu}
      />
      <StoryToast message={chrome.toast} bottom={bottomInset + 96} onHide={chrome.hideToast} />
      {business.on && (
        <DetailsRequestSheet
          ref={sheets.details}
          name={business.displayName}
          phone={business.details.phone}
          sending={business.details.sending}
          onSend={(request) =>
            void business.details.send(story.id, request, () => sheets.details.current?.dismiss())
          }
          onDismiss={() => {
            business.setDetailsOpen(false);
            setSheetOpen(false);
          }}
        />
      )}

      {business.pollsOn && (
        <PublicAnswersSheet
          ref={sheets.publicAnswers}
          storyId={business.answersFor}
          onClose={() => {
            business.setAnswersFor(null);
            setSheetOpen(false);
          }}
        />
      )}
      {business.on && (
        <AskSheet
          ref={sheets.ask}
          sending={business.questions.asking}
          onSend={(body, done) => {
            if (business.askFor) business.questions.ask(business.askFor, body, done);
          }}
          onDismiss={() => {
            business.setAskFor(null);
            setSheetOpen(false);
          }}
        />
      )}
      {business.on && (
        <ViewingSheet
          ref={sheets.viewing}
          storyId={business.viewingFor}
          businessIdentityId={author.author.identityId}
          propertyId={story.property?.id}
          notify={chrome.setToast}
          onDismiss={() => {
            business.setViewingFor(null);
            setSheetOpen(false);
          }}
        />
      )}
      {business.pollsOn && isMine && (
        <PollVotersSheet
          ref={sheets.pollVoters}
          poll={business.votersOf}
          onClose={() => {
            business.setVotersOf(null);
            setSheetOpen(false);
          }}
        />
      )}

      {!isMine && (
        <ConfirmActionSheet
          ref={sheets.block}
          variant="danger"
          icon={<WarningTriangleIcon color="#15304D" />}
          iconBackground="#F9FAFE"
          title={t('stories.block.title', { name: author.author.name })}
          description={BLOCK_CONSEQUENCES}
          confirmLabel={t('stories.block.confirm')}
          onConfirm={onBlock}
          onCancel={() => setSheetOpen(false)}
        />
      )}

      <StoryViewerSheets
        isMine={isMine}
        viewersSheet={sheets.viewers}
        deleteSheet={sheets.delete}
        reportSheet={sheets.report}
        viewersFor={chrome.viewersFor}
        onViewersClosed={() => {
          chrome.setViewersFor(null);
          setSheetOpen(false);
        }}
        onDelete={onDelete}
        onReport={onReport}
        onDismiss={() => setSheetOpen(false)}
      />
      {isMine && (
        <OwnStoryOptionsSheet
          ref={sheets.own}
          storyId={story.id}
          inHighlight={inOwnHighlight}
          // Opened from the ⋮ menu at «إضافة إلى المميزة»
          startAt="pick"
          onRemoveFromHighlight={onRemoveFromHighlight}
          // Opened once the options have closed; still paused meanwhile
          onDelete={() => sheets.delete.current?.present()}
          onDismiss={() => setSheetOpen(false)}
        />
      )}
    </>
  );
}
