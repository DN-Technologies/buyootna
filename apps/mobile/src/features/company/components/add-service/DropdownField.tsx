import { Image } from 'expo-image';
import { type ReactNode,useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { ChevronDownIcon } from '@/assets/icons/company-add';

interface DropdownFieldProps {
  testID: string;
  label: string;
  placeholder: string;
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  // A locked field shows its value greyed, with a padlock (Figma 8461:26357)
  locked?: boolean;
  // The field's border: 1 unless a design says otherwise (the office's
  // «إضافة خدمة», Figma 11104:54723, has 0.5)
  borderWidth?: number;
  // The field's corners: 6 unless a design says otherwise (the verification
  // forms, Figma 10541:181051, have 8)
  radius?: number;
  // The red * after the label (a locked field has none, Figma 10541:181415)
  required?: boolean;
  // Label to field, and field to the open panel: 6 and 8 unless a design
  // says otherwise (the office's «إضافة خدمة», Figma 10562:81778: 12 and 2)
  labelGap?: number;
  panelGap?: number;
  // A flat panel padded evenly, no shadow (Figma 9975:142701)
  flatPanel?: boolean;
  children: ReactNode;
}


/**
 * A labelled field that opens an options panel under it (Figma 4410:167341
 * closed, 4410:167821 / 8455:24388 open): the value on the right, the
 * chevron on the left. The open panel lies over the fields below instead
 * of pushing them down: it stays inside this view (Android only delivers
 * taps within a view's bounds), which gives back its height with a
 * negative margin and draws above its siblings.
 */
export default function DropdownField({
  testID,
  label,
  placeholder,
  value,
  isOpen,
  onToggle,
  locked = false,
  borderWidth = 1,
  radius = 6,
  required = true,
  labelGap = 6,
  panelGap = 8,
  flatPanel = false,
  children,
}: DropdownFieldProps) {
  const [panelHeight, setPanelHeight] = useState(0);
  const overlay = isOpen
    ? {
        zIndex: 20,
        elevation: 20,
        marginBottom: -(panelHeight + panelGap),
      }
    : null;

  return (
    <View style={[{ gap: labelGap }, overlay]}>
      <Text
        className={`font-cairo-medium text-[14px] ${locked ? 'text-[#A0A0A0]' : 'text-[#111111]'}`}
        style={{ writingDirection: 'rtl' }}
      >
        {label}
        {required && <Text className="text-[#D12121]"> *</Text>}
      </Text>

      <TouchableOpacity
        testID={testID}
        activeOpacity={locked ? 1 : 0.7}
        disabled={locked}
        onPress={onToggle}
        className="h-[46px] w-full flex-row items-center justify-between gap-2 border-[#ECECEC] bg-white px-3"
        style={{ borderWidth, borderRadius: radius }}
      >
        <Text
          testID={`${testID}-value`}
          numberOfLines={1}
          className={`flex-1 font-cairo text-[14px] ${
            value && !locked ? 'text-[#111111]' : 'text-[#979797]'
          }`}
          style={{ writingDirection: 'rtl' }}
        >
          {value || placeholder}
        </Text>
        {locked ? (
          // Figma 8461:26357: a padlock where the chevron was
          <Image
            testID={`${testID}-locked`}
            source={require('@/assets/icons/services/lock.svg')}
            style={{ width: 18, height: 18 }}
            contentFit="contain"
          />
        ) : (
          <View style={isOpen ? { transform: [{ rotate: '180deg' }] } : null}>
            <ChevronDownIcon />
          </View>
        )}
      </TouchableOpacity>

      {isOpen && (
        <View
          testID={`${testID}-options`}
          onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
          className={`max-h-[320px] rounded-[6px] border border-[#ECECEC] bg-white ${
            flatPanel ? 'p-3' : 'px-[14px] py-3'
          }`}
          style={{
            marginTop: panelGap - labelGap,
            // Hidden for the first frame, until its height is known
            opacity: panelHeight ? 1 : 0,
            ...(flatPanel
              ? null
              : {
                  shadowColor: '#212529',
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                }),
          }}
        >
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
