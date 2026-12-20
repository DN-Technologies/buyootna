import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import type { ListingMatches } from '@/shared/api/listingMatches.service';

import MatchRow from './MatchRow';
import { MATCHES_TEXT } from './strings';

const NONE: string[] = [];

interface Props {
  found: ListingMatches | undefined;
  // The clients already added to the story's audience
  picked: string[] | undefined;
  onDone: (clientIds: string[]) => void;
}

/**
 * Business Stories D2 «عملاء مطابقون»: the clients the linked ad suits, best
 * first, each with the score and every criterion met or not. Nobody is
 * picked to start with, and nothing changes until the button.
 */
const MatchesSheet = forwardRef<BottomSheetModal, Props>(
  ({ found, picked = NONE, onDone }, ref) => {
    const [selected, setSelected] = useState(picked);
    // Changed outside (another ad linked, the audience sheet): start from it
    const [from, setFrom] = useState(picked);
    if (from !== picked) {
      setFrom(picked);
      setSelected(picked);
    }
    const matches = found?.matches ?? [];
    // Only who is still listed: one who stopped sharing meanwhile is gone
    const chosen = matches.map((m) => m.clientId).filter((id) => selected.includes(id));
    const all = matches.length > 0 && chosen.length === matches.length;
    const removing = chosen.length === 0 && picked.length > 0;

    const toggle = (id: string) =>
      setSelected(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
    const done = () => {
      onDone(chosen);
      if (ref && 'current' in ref) ref.current?.dismiss();
    };

    return (
      <ClientSheet
        ref={ref}
        testID="matches-sheet"
        title={MATCHES_TEXT.title}
        onDismiss={() => setSelected(picked)}
      >
        <Text className="text-left font-cairo text-[12px] leading-[18px] text-[#6B6A6A]">
          {MATCHES_TEXT.intro}
        </Text>
        <View className="mt-2 flex-row items-center justify-between">
          <Text
            testID="matches-count"
            className="text-left font-cairo-semibold text-[13px] text-[#15304D]"
          >
            {found && found.total > matches.length
              ? MATCHES_TEXT.best(matches.length, found.total)
              : ''}
          </Text>
          <TouchableOpacity
            testID="matches-select-all"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setSelected(all ? NONE : matches.map((m) => m.clientId))}
          >
            <Text className="font-cairo-semibold text-[13px] text-[#C5A36D]">
              {all ? MATCHES_TEXT.clearAll : MATCHES_TEXT.selectAll}
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ maxHeight: 380 }}>
          {matches.map((m) => (
            <MatchRow
              key={m.clientId}
              match={m}
              checked={chosen.includes(m.clientId)}
              onPress={() => toggle(m.clientId)}
            />
          ))}
        </ScrollView>
        {!!found?.outsideApp && (
          <Text
            testID="matches-outside"
            className="mt-2 text-left font-cairo text-[12px] text-[#6B6A6A]"
          >
            {MATCHES_TEXT.outsideApp(found.outsideApp)}
          </Text>
        )}
        <View className="flex-row py-2">
          <SheetButton
            testID="matches-done"
            label={removing ? MATCHES_TEXT.remove : MATCHES_TEXT.add(chosen.length)}
            disabled={chosen.length === 0 && !removing}
            onPress={done}
          />
        </View>
      </ClientSheet>
    );
  },
);
MatchesSheet.displayName = 'MatchesSheet';
export default MatchesSheet;
