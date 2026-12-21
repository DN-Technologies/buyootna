import { Feather } from '@expo/vector-icons';

import MenuItem from '@/shared/components/ui/MenuItem';

const GlobeIcon = ({ color = '#111111' }: { color?: string; size?: number }) => (
  <Feather name="globe" size={18} color={color} />
);

/** Switches the app's language; the title is the language it switches to. */
export default function LanguageMenuItem({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return <MenuItem icon={GlobeIcon} title={label} onPress={onPress} />;
}
