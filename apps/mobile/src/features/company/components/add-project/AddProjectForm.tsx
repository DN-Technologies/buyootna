import { Text, TextInput, View } from 'react-native';

import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import ProjectImagesField from './ProjectImagesField';
import { DESCRIPTION_MAX_LENGTH } from './useAddProject';

const inputClassName =
  `h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`;

interface AddProjectFormProps {
  projectTitle: string;
  onProjectTitleChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  images: string[];
  onPickImages: () => void;
  onRemoveImage: (uri: string) => void;
}

export default function AddProjectForm({
  projectTitle,
  onProjectTitleChange,
  description,
  onDescriptionChange,
  images,
  onPickImages,
  onRemoveImage,
}: AddProjectFormProps) {
  return (
    <View className="gap-5 px-4 pb-6 pt-5">
      {/* 1. Project title */}
      <View className="gap-1.5">
        <FieldLabel text={t('companyApp.portfolio.title')} />
        <TextInput
          value={projectTitle}
          onChangeText={onProjectTitleChange}
          placeholder={t('companyApp.describeForClients')}
          placeholderTextColor="#979797"
          className={inputClassName}
          style={CONTENT_TEXT}
        />
      </View>

      {/* 2. Description */}
      <View className="gap-1.5">
        <FieldLabel text={t('activity.ads.description')} />
        <TextInput
          value={description}
          onChangeText={onDescriptionChange}
          placeholder={t('companyApp.describeForClients')}
          placeholderTextColor="#979797"
          multiline
          textAlignVertical="top"
          maxLength={DESCRIPTION_MAX_LENGTH}
          className={`h-[95px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 pt-4 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`}
          style={CONTENT_TEXT}
        />
        <Text
          className="mt-0.5 font-cairo-medium text-[12px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('companyApp.maxLength', { n: DESCRIPTION_MAX_LENGTH })}
        </Text>
      </View>

      {/* 3. Images */}
      <ProjectImagesField
        images={images}
        onPick={onPickImages}
        onRemove={onRemoveImage}
      />
    </View>
  );
}
