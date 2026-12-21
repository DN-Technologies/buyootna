import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import ProjectDetailsView from '@/shared/components/company/ProjectDetailsView';
import { useCompanyDetails } from '@/shared/hooks/providers/useCompanyDetails';
import { t } from '@/shared/i18n';

/**
 * A company's profile › المعرض › a project: «تفاصيل العمل» for clients —
 * the same view the company previews (QA), without its actions.
 */
export default function CompanyProjectDetailsPage() {
  const router = useRouter();
  const { projectId, companyId } = useLocalSearchParams<{
    projectId: string;
    companyId: string;
  }>();
  const { projects, isLoading } = useCompanyDetails(companyId);
  const project = projects.find((p) => p.id === projectId);

  return (
    <SafeAreaView className="flex-1 bg-white" testID="company-project-details">
      <CompanyFormHeader title={t('companyApp.project.details')} onBack={() => router.back()} />
      {isLoading && !project ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : !project ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-cairo-medium text-sm text-[#6B6A6A]">
            {t('companyApp.project.gone')}
          </Text>
        </View>
      ) : (
        <ProjectDetailsView
          title={project.title}
          description={project.description}
          images={project.images?.length ? project.images : project.imageUrl ? [project.imageUrl] : []}
          dateLabel={project.completedDate || undefined}
        />
      )}
    </SafeAreaView>
  );
}
