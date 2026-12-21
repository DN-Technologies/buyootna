import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ClientSheet from '@/features/company-clients/components/ClientSheet';
import {
  type ClosedListing,
  type CloseOutcome,
  storyListingsService,
} from '@/shared/api/storyListings.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { presentSheet } from '@/shared/utils/presentSheet';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { CLOSED_LABEL, CLOSING_TEXT as T } from './strings';

/** The ad being closed, and what a deal on it is called («تم البيع»). */
export interface ListingToClose {
  id: string;
  dealLabel: string;
  // Named on the composer when its story is posted
  storyLabel: string;
}

export interface CloseListingHandle {
  start: (listing: ListingToClose) => void;
}

const LOOK = {
  primary: { box: 'bg-[#15304D]', text: 'text-white' },
  plain: { box: 'border border-[#E2E8F0] bg-white', text: 'text-[#111111]' },
  danger: { box: 'border border-[#E2E8F0] bg-white', text: 'text-[#9C1E28]' },
};

function Choice({
  testID,
  label,
  onPress,
  disabled,
  look = 'plain',
}: {
  testID: string;
  label: string;
  onPress: () => void;
  disabled: boolean;
  look?: keyof typeof LOOK;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      className={`h-12 w-full items-center justify-center rounded-[24px] px-5 ${LOOK[look].box}`}
      style={{ opacity: disabled ? 0.6 : 1 }}
    >
      <Text className={`font-cairo-semibold text-[14px] ${LOOK[look].text}`}>{label}</Text>
    </TouchableOpacity>
  );
}

/**
 * Business Stories B6: closing an ad. First how («تم البيع», or another
 * reason), then, once it's closed, what about its live stories: keep them
 * with the ribbon, delete them, or announce the deal in a new one. Nothing
 * is posted or deleted without a tap; closing the sheet keeps the stories.
 */
const CloseListingSheet = forwardRef<
  CloseListingHandle,
  { onChanged: (message: string) => void }
>(({ onChanged }, ref) => {
  const router = useRouter();
  const sheet = useRef<BottomSheetModal>(null);
  const [listing, setListing] = useState<ListingToClose | null>(null);
  const [result, setResult] = useState<ClosedListing | null>(null);
  const [busy, setBusy] = useState(false);

  useImperativeHandle(ref, () => ({
    start: (next) => {
      setListing(next);
      setResult(null);
      // After the ad's own sheet has closed
      requestAnimationFrame(() => presentSheet(sheet));
    },
  }));

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, T.failed));
    } finally {
      setBusy(false);
    }
  };

  const close = (outcome: CloseOutcome) =>
    run(async () => {
      if (!listing) return;
      const closed = await storyListingsService.close(listing.id, outcome);
      onChanged(T.closed);
      // Nothing to decide: no deal to announce, no story left showing
      if (closed.reason === 'OTHER' && closed.liveStories === 0) sheet.current?.dismiss();
      else setResult(closed);
    });

  const deleteStories = () =>
    run(async () => {
      if (!listing) return;
      await storyListingsService.deleteStories(listing.id);
      onChanged(T.removed);
      sheet.current?.dismiss();
    });

  const live = result?.liveStories ?? 0;
  const isDeal = !!result && result.reason !== 'OTHER';
  const label = result
    ? CLOSED_LABEL[result.reason === 'OTHER' ? 'UNAVAILABLE' : result.reason]
    : '';

  const announce = () => {
    if (!listing) return;
    sheet.current?.dismiss();
    router.push({
      pathname: '/stories/new',
      params: { propertyId: listing.id, propertyLabel: `${label} · ${listing.storyLabel}` },
    } as never);
  };

  return (
    <ClientSheet
      ref={sheet}
      testID="close-listing-sheet"
      title={result ? (isDeal ? label : T.closed) : T.askTitle}
    >
      <Text
        testID="close-listing-hint"
        className="pb-4 pt-1 font-cairo-medium text-[14px] leading-[21px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {!result ? T.askHint : live > 0 ? `${T.live(live)} ${T.keptAs(label)}` : T.celebrate}
      </Text>

      <View className="gap-2">
        {!result ? (
          <>
            <Choice
              testID="close-listing-deal"
              look="primary"
              label={listing?.dealLabel ?? ''}
              disabled={busy}
              onPress={() => void close('DEAL')}
            />
            <Choice
              testID="close-listing-other"
              label={T.other}
              disabled={busy}
              onPress={() => void close('OTHER')}
            />
          </>
        ) : (
          <>
            {isDeal && (
              <Choice
                testID="close-listing-announce"
                look="primary"
                label={T.announce(label)}
                disabled={busy}
                onPress={announce}
              />
            )}
            <Choice
              testID="close-listing-keep"
              label={live > 0 ? T.keep : T.notNow}
              disabled={busy}
              onPress={() => sheet.current?.dismiss()}
            />
            {live > 0 && (
              <Choice
                testID="close-listing-delete-stories"
                look="danger"
                label={T.remove(live)}
                disabled={busy}
                onPress={() => void deleteStories()}
              />
            )}
          </>
        )}
      </View>
    </ClientSheet>
  );
});

CloseListingSheet.displayName = 'CloseListingSheet';

export default CloseListingSheet;
