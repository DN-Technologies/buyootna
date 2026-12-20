import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRef, useState } from 'react';

import { useServiceTypeSelection } from '@/features/company/components/add-service/useServiceTypeSelection';
import { OTHER_TYPE } from '@/shared/data/serviceCatalog';
import { presentSheet } from '@/shared/utils/presentSheet';

interface Choice {
  types: string[];
  title: string;
}
const NONE: Choice = { types: [], title: '' };

/**
 * «الخدمات» on company sign-up: ticked from the chosen «التخصص»'s list
 * instead of typed (owner). Sent as one «،»-separated text, as before;
 * «اخرى» goes as the name typed for it.
 */
export function useSignupServices(
  specialty: string | undefined,
  onChange: (services: string) => void,
) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const selection = useServiceTypeSelection(specialty ?? '', []);
  const [title, setTitle] = useState('');
  // What the field shows; the sheet may be closed without «اضافة»
  const [saved, setSaved] = useState<Choice>(NONE);

  const apply = (choice: Choice) => {
    selection.setSelectedTypes(choice.types);
    setTitle(choice.title);
  };

  const open = () => {
    apply(saved);
    presentSheet(sheetRef);
  };

  // Another specialty has other services
  const reset = () => {
    setSaved(NONE);
    apply(NONE);
    onChange('');
  };

  // A comma in the name would make it two services
  const otherName = title.replace(/[,،\n]/g, ' ').replace(/\s+/g, ' ').trim();

  const add = () => {
    onChange(
      selection.types
        .map((type) => (type === OTHER_TYPE ? otherName : type))
        .join('، '),
    );
    setSaved({ types: selection.selectedTypes, title });
    sheetRef.current?.dismiss();
  };

  return {
    sheetRef,
    open,
    reset,
    add,
    title,
    setTitle,
    options: selection.typeOptions,
    selected: selection.selectedTypes,
    toggle: selection.toggleType,
    needsTitle: selection.hasOther,
    // Unticking everything is fine too: the field is optional
    canAdd:
      (selection.types.length > 0 || saved.types.length > 0) &&
      (!selection.hasOther || otherName.length > 0),
  };
}
