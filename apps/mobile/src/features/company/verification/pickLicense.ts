import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Platform } from 'react-native';

import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { showPermissionDenied } from '@/shared/utils/permissionDenied';

import type { LicenseFile } from './verification.service';

export const MAX_LICENSE_BYTES = 10 * 1024 * 1024;

export type LicenseSource = 'library' | 'camera' | 'files';

const SOURCES: { id: LicenseSource; label: string }[] = [
  { id: 'library', label: t('companyApp.verify.gallery') },
  { id: 'camera', label: t('companyApp.verify.camera') },
  { id: 'files', label: t('companyApp.verify.files') },
];

const TOO_BIG = () => showAlert(t('common.notice'), t('companyApp.verify.tooBig'));

/**
 * Where the licence comes from (QA: iOS opened only the Files browser, so a
 * licence saved as a photo couldn't be picked). iOS: the system action
 * sheet; Android: the app's alert with the same choices.
 */
export function chooseLicenseSource(): Promise<LicenseSource | null> {
  return new Promise((resolve) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: t('companyApp.verify.upload'),
          options: [...SOURCES.map((s) => s.label), t('common.cancel')],
          cancelButtonIndex: SOURCES.length,
        },
        (index) => resolve(SOURCES[index]?.id ?? null),
      );
      return;
    }
    showAlert(t('companyApp.verify.upload'), undefined, [
      ...SOURCES.map((s) => ({ text: s.label, onPress: () => resolve(s.id) })),
      { text: t('common.cancel'), style: 'cancel' as const, onPress: () => resolve(null) },
    ]);
  });
}

// A photo as a JPEG (an iPhone photo may be HEIC, which the upload refuses)
async function asJpeg(
  asset: ImagePicker.ImagePickerAsset,
): Promise<LicenseFile | null> {
  try {
    const image = await ImageManipulator.manipulate(asset.uri).renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
    const base = (asset.fileName || 'license').replace(/\.[^.]+$/, '');
    return { uri: saved.uri, name: `${base}.jpg`, mimeType: 'image/jpeg' };
  } catch {
    return {
      uri: asset.uri,
      name: asset.fileName || 'license.jpg',
      mimeType: asset.mimeType || 'image/jpeg',
    };
  }
}

async function fromImagePicker(
  result: ImagePicker.ImagePickerResult,
): Promise<LicenseFile | null> {
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  if (asset.fileSize && asset.fileSize > MAX_LICENSE_BYTES) {
    TOO_BIG();
    return null;
  }
  return asJpeg(asset);
}

const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.85,
};

/** One source: the photo library, the camera, or a file (PDF too). */
export async function pickLicenseFrom(
  source: LicenseSource,
): Promise<LicenseFile | null> {
  if (source === 'library') {
    return fromImagePicker(await ImagePicker.launchImageLibraryAsync(PHOTO_OPTIONS));
  }
  if (source === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showPermissionDenied('camera');
      return null;
    }
    return fromImagePicker(await ImagePicker.launchCameraAsync(PHOTO_OPTIONS));
  }
  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/jpeg', 'image/png', 'image/svg+xml', 'application/pdf'],
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets.length) return null;
  const asset = result.assets[0];
  if (asset.size && asset.size > MAX_LICENSE_BYTES) {
    TOO_BIG();
    return null;
  }
  return { uri: asset.uri, name: asset.name, mimeType: asset.mimeType };
}

/** «صورة الرخصة»: asks where from, then picks it. */
export async function pickLicenseFile(): Promise<LicenseFile | null> {
  const source = await chooseLicenseSource();
  return source ? pickLicenseFrom(source) : null;
}
