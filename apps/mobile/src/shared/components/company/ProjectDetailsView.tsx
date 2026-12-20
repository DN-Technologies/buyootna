import type { ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { useImageViewer } from '@/shared/components/media/ImageViewer';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import ProjectPhotoCarousel from './ProjectPhotoCarousel';

// The portfolio card's photo ratio (Figma 343 × 211.85)
const PHOTO_RATIO = 211.853 / 343;

interface ProjectDetailsViewProps {
  title: string;
  description?: string | null;
  images: string[];
  // e.g. «22 نوفمبر 2026»
  dateLabel?: string;
  // Above the photos: the company's «مخفي» note
  notice?: ReactNode;
}

/**
 * «تفاصيل العمل»: one project in full — every photo (a tap opens it full
 * screen), the title, when it was added and the whole description. The
 * same view for the company (its preview) and for clients (QA: a project
 * couldn't be opened, only edited).
 */
export default function ProjectDetailsView({
  title,
  description,
  images,
  dateLabel,
  notice,
}: ProjectDetailsViewProps) {
  const { width: screenWidth } = useWindowDimensions();
  const width = screenWidth - 32;
  const { open, viewer } = useImageViewer();

  return (
    <ScrollView
      testID="project-details"
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
      showsVerticalScrollIndicator={false}
    >
      {notice}
      {images.length > 0 ? (
        <ProjectPhotoCarousel
          testID="project-details-photos"
          images={images}
          width={width}
          height={width * PHOTO_RATIO}
          onPressPhoto={(index) => open(images, index)}
        />
      ) : null}

      <View className="mt-4 gap-2">
        <Text
          testID="project-details-title"
          className="font-cairo-bold text-[18px] leading-[27px] text-[#111111]"
          style={TEXT_DIR}
        >
          {title}
        </Text>
        {dateLabel ? (
          <Text
            className="font-cairo-medium text-[12px] leading-[18px] text-[#A0A0A0]"
            style={TEXT_DIR}
          >
            {t('company.addedOn', { dateLabel })}
          </Text>
        ) : null}
        {description ? (
          <Text
            testID="project-details-description"
            className="mt-2 font-cairo-medium text-[14px] leading-[24px] text-[#3F3F3F]"
            style={CONTENT_TEXT}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {viewer}
    </ScrollView>
  );
}
