import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import type { ClientMatch } from '@/shared/api/listingMatches.service';
import Avatar from '@/shared/components/ui/Avatar';

import { CRITERION_LABEL, MATCHES_TEXT } from './strings';

function CriterionChip({ label, met }: { label: string; met: boolean }) {
  const color = met ? '#15803D' : '#6B6A6A';
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${met ? MATCHES_TEXT.met : MATCHES_TEXT.notMet}`}
      className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
      style={{ backgroundColor: met ? '#EAF6EE' : '#F1F5F9' }}
    >
      <MaterialCommunityIcons name={met ? 'check' : 'close'} size={12} color={color} />
      <Text className="font-cairo-semibold text-[11px]" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}

/** A matched client: the score, where it comes from, and each criterion. */
export default function MatchRow({
  match,
  checked,
  onPress,
}: {
  match: ClientMatch;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      testID={`match-${match.clientId}`}
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      className="flex-row items-start gap-3 border-b border-[#F1F5F9] py-3"
    >
      <View className="h-9 w-9 overflow-hidden rounded-full">
        <Avatar uri={match.avatarUrl} name={match.name} />
      </View>
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-left font-cairo-medium text-[15px] text-[#111111]"
        >
          {match.name}
        </Text>
        <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">
          {`${MATCHES_TEXT.score(match.matched, match.stated)} · ${MATCHES_TEXT[match.source]}`}
        </Text>
        <View className="mt-1.5 flex-row flex-wrap gap-1.5">
          {match.criteria.map((c) => (
            <CriterionChip key={c.key} label={CRITERION_LABEL[c.key]} met={c.met} />
          ))}
        </View>
      </View>
      <MaterialCommunityIcons
        name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={24}
        color={checked ? '#C5A36D' : '#A6A6A6'}
      />
    </TouchableOpacity>
  );
}
