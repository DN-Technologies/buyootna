import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useMyCompanyProjects } from '@/features/company/hooks/useMyCompanyProjects';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import ProjectDetailsView from '@/shared/components/company/ProjectDetailsView';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import CompanyFormHeader from '../CompanyFormHeader';
import { formatCreatedDate } from './portfolio.utils';
import { usePortfolioActions } from './usePortfolioActions';

/**
 * معرض الأعمال › a project: how it looks to clients, with the company's
 * own actions — «تعديل», hide / show and delete (QA: a project could only
 * be edited, never seen).
 */
export default function ProjectDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects, isLoading } = useMyCompanyProjects();
  const { updateProject, deleteProject } = usePortfolioActions();
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const [busy, setBusy] = useState(false);

  const project = projects.find((p) => p.id === id);

  const toggleHidden = async () => {
    if (!project || busy) return;
    setBusy(true);
    try {
      await updateProject(project.id, { isHidden: !project.isHidden });
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('companyApp.errorTryAgain')));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!project) return;
    try {
      await deleteProject(project.id);
      router.back();
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('companyApp.errorTryAgain')));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" testID="project-details-screen">
      <CompanyFormHeader title={t('companyApp.project.details')} onBack={() => router.back()} />

      {isLoading && !project ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : !project ? (
        <View className="flex-1 items-center justify-center px-6" testID="project-details-missing">
          <Text className="text-center font-cairo-medium text-sm text-[#6B6A6A]">
            {t('companyApp.project.gone')}
          </Text>
        </View>
      ) : (
        <>
          <ProjectDetailsView
            title={project.title}
            description={project.description}
            images={project.images}
            dateLabel={formatCreatedDate(project.createdAt)}
            notice={
              project.isHidden ? (
                <View
                  testID="project-details-hidden"
                  className="mb-3 rounded-lg bg-[#F5F7F9] px-3 py-2"
                >
                  <Text
                    className="font-cairo-medium text-[13px] leading-[20px] text-[#6B6A6A]"
                    style={TEXT_DIR}
                  >
                    {t('companyApp.portfolio.hiddenHint')}
                  </Text>
                </View>
              ) : null
            }
          />

          {/* «تعديل», then hide / show and delete */}
          <View className="absolute bottom-0 w-full gap-2 bg-white px-4 pb-8 pt-3">
            <TouchableOpacity
              testID="project-details-edit"
              activeOpacity={0.85}
              onPress={() => router.push(`/edit-project/${project.id}` as never)}
              className="h-12 items-center justify-center rounded-full bg-[#15304D]"
            >
              <Text className="font-cairo-semibold text-[14px] text-white">{t('officeApp.edit')}</Text>
            </TouchableOpacity>
            <View className="flex-row gap-2">
              <TouchableOpacity
                testID="project-details-toggle-hidden"
                activeOpacity={0.85}
                disabled={busy}
                onPress={() => void toggleHidden()}
                className="h-11 flex-1 items-center justify-center rounded-full bg-[#F5F7F9]"
              >
                <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                  {project.isHidden ? t('companyApp.portfolio.showToClients') : t('officeApp.hide')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="project-details-delete"
                activeOpacity={0.85}
                onPress={() => deleteSheetRef.current?.present()}
                className="h-11 flex-1 items-center justify-center rounded-full border border-[#D12121]"
              >
                <Text className="font-cairo-semibold text-[14px] text-[#D12121]">{t('officeApp.delete')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      <ConfirmActionSheet
        ref={deleteSheetRef}
        variant="danger"
        title={t('companyApp.portfolio.deleteTitle')}
        description={t('companyApp.portfolio.deleteBody')}
        confirmLabel={t('companyApp.portfolio.delete')}
        iconBackground="#FFEBEB"
        icon={
          <Image
            source={require('@/assets/icons/portfolio/delete-trash.svg')}
            style={{ width: 32, height: 32 }}
            contentFit="contain"
          />
        }
        onConfirm={() => void confirmDelete()}
      />
    </SafeAreaView>
  );
}
