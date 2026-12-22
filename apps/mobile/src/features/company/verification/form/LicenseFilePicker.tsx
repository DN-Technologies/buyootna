import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { FileUploadDropzoneIcon } from '@/assets/icons/more';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';
import { uploadFormatsHint } from '@/shared/utils/uploadHint';

import type { LicenseFile } from '../verification.service';
import { LicenseFileRow } from '../VerificationParts';

/** The dashed drop zone (Figma «File Upload Dropzone»). */
export function LicenseDropzone({ onPick }: { onPick: () => void }) {
  return (
    <TouchableOpacity
      testID="verification-license-file"
      activeOpacity={0.7}
      onPress={onPick}
      className="w-full items-center justify-center rounded-[4px] border border-dashed border-[#D7D7D7] bg-white px-6 py-4"
    >
      <View className="w-full items-center gap-2">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F5F7F9]">
          <FileUploadDropzoneIcon size={24} color="#15304D" />
        </View>
        <Text className="text-center font-cairo-medium text-[14px] leading-[21px] text-[#111111]">
          <Text className="font-cairo-bold text-[#15304D]">{t('officeApp.profile.tapHere')}</Text>{' '}
          {t('officeApp.profile.toUpload')}
        </Text>
        <Text
          className="w-full text-center font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]"
          style={TEXT_DIR}
        >
          {uploadFormatsHint('JPG, PNG, PDF')}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/**
 * The licence image: the drop zone until one is picked, then the picked
 * file and «استبدال صورة الرخصة» (Figma 10541:181198).
 */
export default function LicenseFilePicker({
  file,
  onPick,
}: {
  file: LicenseFile | null;
  onPick: () => void;
}) {
  const [pickedAt] = useState(() => new Date().toISOString());
  if (!file) return <LicenseDropzone onPick={onPick} />;
  return (
    <View className="w-full gap-3">
      <LicenseFileRow
        url={file.uri}
        name={file.name}
        mimeType={file.mimeType}
        date={pickedAt}
        received
      />
      <TouchableOpacity
        testID="verification-replace-file"
        activeOpacity={0.7}
        onPress={onPick}
        className="w-full items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white px-5 py-3"
      >
        <Text
          className="font-cairo-bold text-[14px] text-[#111111]"
          style={{ lineHeight: 21 }}
        >
          {t('companyApp.verify.replace')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
