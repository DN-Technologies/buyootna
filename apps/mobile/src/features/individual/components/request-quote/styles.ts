import { TextStyle } from 'react-native';

import { INPUT_ALIGN } from '@/shared/utils/rtlText';

export const requestQuoteInputStyle: TextStyle = {
  height: 44,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: '#E5E7EB',
  backgroundColor: '#FFFFFF',
  paddingHorizontal: 16,
  fontFamily: 'Cairo_400Regular',
  fontSize: 13,
  color: '#111111',
  textAlign: INPUT_ALIGN,
};

// The app's placeholder grey (same as the dropdowns' and other forms')
export const PLACEHOLDER_COLOR = '#979797';
