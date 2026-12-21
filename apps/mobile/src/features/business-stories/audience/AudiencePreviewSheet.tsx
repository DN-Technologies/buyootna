import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import ClientSheet from '@/features/company-clients/components/ClientSheet';
import type {
  AudiencePerson,
  AudiencePreview,
  AudienceReason,
} from '@/shared/api/storyAudience.service';
import Avatar from '@/shared/components/ui/Avatar';

import { AUDIENCE_TEXT } from './strings';

const NAVY = '#15304D';

interface Props {
  preview: AudiencePreview | undefined;
  loading: boolean;
  failed: boolean;
}

export function reasonLabel(reason: AudienceReason): string {
  if (reason.kind === 'all') return AUDIENCE_TEXT.fromAll;
  if (reason.kind === 'client') return AUDIENCE_TEXT.fromClients;
  if (reason.kind === 'match') return AUDIENCE_TEXT.fromMatch;
  if (reason.kind === 'segment') return AUDIENCE_TEXT.fromSegment(reason.name);
  return AUDIENCE_TEXT.fromList(reason.name);
}

function Chip({ label, tone = 'gold' }: { label: string; tone?: 'gold' | 'red' | 'grey' }) {
  const colors = {
    gold: { bg: '#FAF2DB', fg: '#8A6A2F' },
    red: { bg: '#FDECEC', fg: '#DC2626' },
    grey: { bg: '#F1F5F9', fg: '#6B6A6A' },
  }[tone];
  return (
    <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: colors.bg }}>
      <Text className="font-cairo-semibold text-[11px]" style={{ color: colors.fg }}>
        {label}
      </Text>
    </View>
  );
}

function PersonRow({
  person,
  testID,
  chip,
}: {
  person: AudiencePerson;
  testID: string;
  chip?: { label: string; tone: 'gold' | 'red' | 'grey' };
}) {
  return (
    <View testID={testID} className="flex-row items-center gap-3 py-2">
      <View className="h-9 w-9 overflow-hidden rounded-full">
        <Avatar uri={person.avatarUrl} name={person.name} />
      </View>
      <Text
        numberOfLines={1}
        className="flex-1 text-left font-cairo-medium text-[15px] text-[#111111]"
      >
        {person.name}
      </Text>
      {chip && <Chip label={chip.label} tone={chip.tone} />}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-3">
      <Text className="text-left font-cairo-semibold text-[13px] text-[#6B6A6A]">{title}</Text>
      {children}
    </View>
  );
}

/**
 * Business Stories A5 «عرض الجمهور»: the count large at the top, where the
 * people come from, each person with why, then who is excluded and who is
 * outside the app (they can't see stories). The same people publish would
 * reach now; a later change to the book can change it at publish time.
 */
const AudiencePreviewSheet = forwardRef<BottomSheetModal, Props>(
  ({ preview, loading, failed }, ref) => (
    <ClientSheet
      ref={ref}
      testID="audience-preview-sheet"
      title={AUDIENCE_TEXT.previewTitle}
      // Over the audience sheet, which keeps the choice being made
      stackBehavior="push"
    >
      {!preview ? (
        <View className="items-center py-8">
          {loading ? (
            <ActivityIndicator color={NAVY} />
          ) : (
            <Text className="font-cairo text-[14px] text-[#6B6A6A]">
              {failed ? AUDIENCE_TEXT.previewFailed : AUDIENCE_TEXT.emptyHint}
            </Text>
          )}
        </View>
      ) : (
        <ScrollView style={{ maxHeight: 460 }}>
          <Text
            testID="audience-preview-total"
            className="py-2 text-left font-cairo-bold text-[22px] text-[#15304D]"
          >
            {AUDIENCE_TEXT.willSee(preview.total)}
          </Text>
          {preview.sources.length > 0 && (
            <View className="flex-row flex-wrap gap-2">
              {preview.sources.map((s) => (
                <Chip
                  key={s.kind === 'list' ? s.listId : s.kind === 'segment' ? s.segmentId : s.kind}
                  label={`${reasonLabel(s)} · ${s.count}`}
                />
              ))}
            </View>
          )}

          {preview.members.length > 0 ? (
            <Section title={AUDIENCE_TEXT.people}>
              {preview.members.map((m) => (
                <PersonRow
                  key={m.clientId}
                  testID={`audience-preview-member-${m.clientId}`}
                  person={m}
                  chip={{ label: reasonLabel(m.reason), tone: 'gold' }}
                />
              ))}
              {preview.more > 0 && (
                <Text className="py-2 text-left font-cairo text-[13px] text-[#6B6A6A]">
                  {AUDIENCE_TEXT.more(preview.more)}
                </Text>
              )}
            </Section>
          ) : (
            <Text className="py-3 text-left font-cairo text-[13px] text-[#6B6A6A]">
              {AUDIENCE_TEXT.emptyHint}
            </Text>
          )}

          {preview.excluded.length > 0 && (
            <Section title={AUDIENCE_TEXT.excludedTitle}>
              {preview.excluded.map((p) => (
                <PersonRow
                  key={p.clientId}
                  testID={`audience-preview-excluded-${p.clientId}`}
                  person={p}
                  chip={{ label: AUDIENCE_TEXT.exclude, tone: 'red' }}
                />
              ))}
            </Section>
          )}
          {preview.external.length > 0 && (
            <Section title={AUDIENCE_TEXT.externalTitle}>
              {preview.external.map((p) => (
                <PersonRow
                  key={p.clientId}
                  testID={`audience-preview-external-${p.clientId}`}
                  person={p}
                />
              ))}
            </Section>
          )}
        </ScrollView>
      )}
    </ClientSheet>
  ),
);
AudiencePreviewSheet.displayName = 'AudiencePreviewSheet';
export default AudiencePreviewSheet;
