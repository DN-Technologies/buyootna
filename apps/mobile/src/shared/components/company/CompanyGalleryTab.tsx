import { Image as ExpoImage } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { useImageViewer } from '@/shared/components/media/ImageViewer';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

export interface CompanyProjectItemData {
  id: string;
  title: string;
  category?: string;
  imageUrl?: string;
  // All of the project's photos (older APIs only send imageUrl)
  images?: string[];
  completedDate?: string;
  // A معرض الأعمال project's text; the ads mixed into the list have none
  description?: string;
}

interface CompanyGalleryTabProps {
  projects?: CompanyProjectItemData[];
  // A project opens «تفاصيل العمل» (QA: only its photos opened)
  onOpenProject?: (project: CompanyProjectItemData) => void;
}

export default function CompanyGalleryTab({
  projects = [],
  onOpenProject,
}: CompanyGalleryTabProps) {
  // Tap a project: its photos full screen, swipe, pinch / double-tap to zoom
  const { open: openViewer, viewer } = useImageViewer();

  // Real projects only (no stock photos when a company has none yet)
  if (projects.length === 0) {
    return (
      <View testID="company-gallery-empty" className="items-center py-12">
        <Text className="font-cairo-medium text-sm text-[#6B6A6A]">
          {t('company.portfolioEmpty')}
        </Text>
      </View>
    );
  }

  return (
    <View testID="company-gallery-list" className="flex-1 gap-4 pb-24">
      {projects.map((proj) => (
        <View
          key={proj.id}
          className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden"
        >
          {/* Project Image */}
          <TouchableOpacity
            activeOpacity={0.95}
            disabled={!proj.imageUrl && !proj.images?.length}
            testID={`company-project-photo-${proj.id}`}
            accessibilityRole="imagebutton"
            accessibilityLabel={t('company.photosOf', { title: proj.title })}
            onPress={() =>
              // A project opens its details; an ad, its photos as before
              onOpenProject && proj.description !== undefined
                ? onOpenProject(proj)
                : openViewer(
                    proj.images?.length ? proj.images : [proj.imageUrl ?? ''],
                    0,
                  )
            }
            className="h-44 w-full bg-slate-100"
          >
            <ExpoImage
              source={{ uri: proj.imageUrl }}
              className="h-full w-full"
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            {(proj.images?.length ?? 0) > 1 && (
              <View className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5">
                <Text className="font-cairo-semibold text-xs text-white">
                  {t('company.photos', { count: proj.images!.length })}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Details (a project's open «تفاصيل العمل» too) */}
          <TouchableOpacity
            activeOpacity={0.9}
            disabled={!onOpenProject || proj.description === undefined}
            onPress={() => onOpenProject?.(proj)}
            testID={`company-project-open-${proj.id}`}
            className="p-4"
          >
            {proj.category && (
              <Text
                className="mb-1 font-cairo-medium text-xs text-[#B28648]"
                style={TEXT_DIR}
              >
                {proj.category}
              </Text>
            )}
            <Text
              className="font-cairo-bold text-base leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {proj.title}
            </Text>
            {proj.description ? (
              <Text
                className="mt-1 font-cairo-medium text-[13px] leading-[20px] text-[#6B6A6A]"
                style={CONTENT_TEXT}
                numberOfLines={1}
              >
                {proj.description}
              </Text>
            ) : null}
          </TouchableOpacity>
        </View>
      ))}

      {viewer}
    </View>
  );
}
