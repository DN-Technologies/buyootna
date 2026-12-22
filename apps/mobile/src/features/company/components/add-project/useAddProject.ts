import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { companyService } from '@/shared/api/company.service';
import { propertiesService } from '@/shared/api/properties.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { shrinkPhotos } from '@/shared/utils/pickImage';

export const DESCRIPTION_MAX_LENGTH = 100;
export const MAX_IMAGES = 3;

/**
 * اضافة مشروع لمعرض الأعمال's state and submission: images are picked from
 * the gallery (up to MAX_IMAGES), uploaded via the properties media
 * endpoint, and the project is created on the company persona.
 */
export function useAddProject() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const [projectTitle, setProjectTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const successSheetRef = useRef<BottomSheetModal>(null);

  const isValid =
    projectTitle.trim().length > 0 &&
    description.trim().length > 0 &&
    description.length <= DESCRIPTION_MAX_LENGTH &&
    images.length > 0;

  const pickImages = async () => {
    try {
      // The system photo picker needs no permission (iOS 11+, Android):
      // asking for one left a denied user stuck with no way on (QA)
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: MAX_IMAGES - images.length,
      });

      if (!result.canceled && result.assets) {
        const picked = await shrinkPhotos(
          result.assets.slice(0, MAX_IMAGES - images.length),
        );
        setImages((prev) => [...prev, ...picked].slice(0, MAX_IMAGES));
      }
    } catch (error) {
      console.error('Error picking images:', error);
    }
  };

  const removeImage = (uri: string) => {
    setImages((prev) => prev.filter((image) => image !== uri));
  };

  const submit = async () => {
    if (!isValid || isSubmitting) return;
    // The keyboard closes as the button is pressed: what follows (the
    // success sheet, an error, the subscription prompt) opened under it (QA)
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      const urls = await propertiesService.uploadImages(images);
      await companyService.createProject({
        title: projectTitle.trim(),
        description: description.trim(),
        images: urls,
      });
      refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['companyProjects'] });
      setIsSubmitting(false);
      successSheetRef.current?.present();
    } catch (error) {
      setIsSubmitting(false);
      if (handleSubscriptionRequired(error, router)) return;
      showAlert(
        t('companyApp.portfolio.publishFailed'),
        getApiErrorMessage(error, t('companyApp.errorTryAgain')),
        [{ text: t('common.ok') }],
      );
    }
  };

  // «عرض المشروع»: the company's own معرض الأعمال, where the new project
  // is first (QA: it opened the public profile). Replace, so back doesn't
  // return to the filled-in form.
  const viewProject = () => {
    successSheetRef.current?.dismiss();
    router.replace('/company-projects' as never);
  };

  const addAnother = () => {
    successSheetRef.current?.dismiss();
    setProjectTitle('');
    setDescription('');
    setImages([]);
  };

  return {
    // Navigation
    goBack: () => router.back(),
    // Fields
    projectTitle,
    setProjectTitle,
    description,
    setDescription,
    // Images
    images,
    pickImages,
    removeImage,
    // Submit
    isValid,
    isSubmitting,
    submit,
    // Success sheet actions
    successSheetRef,
    viewProject,
    addAnother,
  };
}
