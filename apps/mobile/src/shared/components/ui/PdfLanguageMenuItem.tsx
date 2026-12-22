import { Feather } from '@expo/vector-icons';

import MenuItem from '@/shared/components/ui/MenuItem';

const DocumentIcon = ({ color = '#111111' }: { color?: string; size?: number }) => (
  <Feather name="file-text" size={18} color={color} />
);

/** «لغة الفواتير: …»: the language PDF invoices and statements are made in. */
export default function PdfLanguageMenuItem({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return <MenuItem icon={DocumentIcon} title={label} onPress={onPress} />;
}
