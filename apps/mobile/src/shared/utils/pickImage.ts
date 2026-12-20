import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { showPermissionDenied } from '@/shared/utils/permissionDenied';

/** A picked image, ready for a multipart upload. */
export interface PickedImage {
  uri: string;
  name: string;
  mimeType: string;
}

const PICK_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

const toPicked = (
  result: ImagePicker.ImagePickerResult,
  fallbackName: string,
): PickedImage | null => {
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName || fallbackName,
    mimeType: asset.mimeType || 'image/jpeg',
  };
};

async function fromCamera(name: string): Promise<PickedImage | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    // iOS asks once: after a refusal only Settings can turn it on
    showPermissionDenied('camera');
    return null;
  }
  return toPicked(await ImagePicker.launchCameraAsync(PICK_OPTIONS), name);
}

/** The centred square of a photo (null: already square). */
export function squareCropRect(width: number, height: number) {
  if (!width || !height || width === height) return null;
  const side = Math.min(width, height);
  return {
    originX: Math.round((width - side) / 2),
    originY: Math.round((height - side) / 2),
    width: side,
    height: side,
  };
}

// A logo or a profile photo never needs more than this
const SQUARE_MAX_SIDE = 1024;

async function toSquare(
  asset: ImagePicker.ImagePickerAsset,
  name: string,
): Promise<PickedImage> {
  const rect = squareCropRect(asset.width, asset.height);
  const side = rect?.width ?? asset.width;
  const context = ImageManipulator.manipulate(asset.uri);
  if (rect) context.crop(rect);
  if (side > SQUARE_MAX_SIDE) {
    context.resize({ width: SQUARE_MAX_SIDE, height: SQUARE_MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  // Saved as JPEG: the picked file's name, with .jpg
  const base = (asset.fileName || name).replace(/\.\w+$/, '');
  return { uri: saved.uri, name: `${base}.jpg`, mimeType: 'image/jpeg' };
}

async function fromLibrary(name: string): Promise<PickedImage | null> {
  // The system photo picker needs no permission (iOS 11+, Android): asking
  // for one left a denied user stuck with no way on (QA)
  if (Platform.OS !== 'ios') {
    return toPicked(
      await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS),
      name,
    );
  }
  // iOS: with the built-in editor the picker falls back to the old full
  // library screen, which loads every photo first and took long to open
  // (owner). The fast system picker, then the centred square here
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  if (result.canceled || !result.assets[0]) return null;
  try {
    return await toSquare(result.assets[0], name);
  } catch {
    // Never lose the pick over the crop: the photo as it is
    return toPicked(result, name);
  }
}

/**
 * A logo: the photo library at once, then a square crop (owner: straight to
 * the studio, no «إضافة صورة» choice first). It opened the Files app before,
 * where people don't keep their photos (QA). Null when cancelled.
 */
export function pickSquareImage(name = 'logo.jpg'): Promise<PickedImage | null> {
  return fromLibrary(name);
}

/** The camera, for a logo, if it's wanted back as a choice. */
export function takeSquarePhoto(name = 'logo.jpg'): Promise<PickedImage | null> {
  return fromCamera(name);
}

// An ad's or a project's photo: sharp on any phone at full screen, and
// ~200–400 KB as JPEG instead of the camera's 3–4 MB (owner: photos were
// slow to show)
export const PHOTO_MAX_SIDE = 1600;
const PHOTO_COMPRESS = 0.75;

/** The size to shrink a photo to: its long side at most `max` (null: keep). */
export function shrinkSize(width: number, height: number, max = PHOTO_MAX_SIDE) {
  if (!width || !height || Math.max(width, height) <= max) return null;
  return width >= height
    ? { width: max, height: Math.round((height * max) / width) }
    : { width: Math.round((width * max) / height), height: max };
}

/**
 * Picked photos made ready to upload: the long side at most PHOTO_MAX_SIDE,
 * as JPEG. A photo that can't be shrunk goes as it is, never lost.
 */
export async function shrinkPhotos(
  assets: Pick<ImagePicker.ImagePickerAsset, 'uri' | 'width' | 'height'>[],
): Promise<string[]> {
  return Promise.all(
    assets.map(async (asset) => {
      try {
        const context = ImageManipulator.manipulate(asset.uri);
        const size = shrinkSize(asset.width, asset.height);
        if (size) context.resize(size);
        const image = await context.renderAsync();
        const saved = await image.saveAsync({
          compress: PHOTO_COMPRESS,
          format: SaveFormat.JPEG,
        });
        return saved.uri;
      } catch {
        return asset.uri;
      }
    }),
  );
}

/** The centred 3:1 band of a photo, for a cover (null: already 3:1). */
export function coverCropRect(width: number, height: number, ratio = 3) {
  if (!width || !height) return null;
  const targetH = Math.round(width / ratio);
  if (Math.abs(targetH - height) <= 1) return null;
  if (targetH <= height) {
    // Taller than 3:1: keep the full width, the middle band
    return { originX: 0, originY: Math.round((height - targetH) / 2), width, height: targetH };
  }
  // Wider than 3:1: keep the full height, the middle part
  const targetW = Math.round(height * ratio);
  return { originX: Math.round((width - targetW) / 2), originY: 0, width: targetW, height };
}

// 1500 × 500 is sharp on any phone, ~120–250 KB as JPEG
const COVER_WIDTH = 1500;

async function toCover(
  asset: ImagePicker.ImagePickerAsset,
  name: string,
): Promise<PickedImage> {
  const rect = coverCropRect(asset.width, asset.height);
  const width = rect?.width ?? asset.width;
  const context = ImageManipulator.manipulate(asset.uri);
  if (rect) context.crop(rect);
  if (width > COVER_WIDTH) context.resize({ width: COVER_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  const base = (asset.fileName || name).replace(/\.\w+$/, '');
  return { uri: saved.uri, name: `${base}.jpg`, mimeType: 'image/jpeg' };
}

const coverFrom = async (
  result: ImagePicker.ImagePickerResult,
  name: string,
): Promise<PickedImage | null> => {
  if (result.canceled || !result.assets[0]) return null;
  try {
    return await toCover(result.assets[0], name);
  } catch {
    return toPicked(result, name);
  }
};

// Android lets the person frame the 3:1 band itself; iOS's editor is only
// square, and it slows the picker down (#757), so iOS crops the middle
const COVER_PICK: ImagePicker.ImagePickerOptions =
  Platform.OS === 'ios'
    ? { mediaTypes: ['images'], quality: 0.9 }
    : { mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [3, 1] };

/** «صورة الغلاف» from the photo library, as a 3:1 JPEG. Null when cancelled. */
export async function pickCoverImage(name = 'cover.jpg'): Promise<PickedImage | null> {
  return coverFrom(await ImagePicker.launchImageLibraryAsync(COVER_PICK), name);
}

/** «صورة الغلاف» from the camera, as a 3:1 JPEG. */
export async function takeCoverPhoto(name = 'cover.jpg'): Promise<PickedImage | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    showPermissionDenied('camera');
    return null;
  }
  return coverFrom(await ImagePicker.launchCameraAsync(COVER_PICK), name);
}

/** A whole photo (no crop) as a JPEG, its long side at most PHOTO_MAX_SIDE. */
async function toPhoto(
  result: ImagePicker.ImagePickerResult,
  name: string,
): Promise<PickedImage | null> {
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    const size = shrinkSize(asset.width, asset.height);
    if (size) context.resize(size);
    const image = await context.renderAsync();
    // JPEG whatever was picked: the API takes JPG or PNG, not HEIC
    const saved = await image.saveAsync({
      compress: PHOTO_COMPRESS,
      format: SaveFormat.JPEG,
    });
    const base = (asset.fileName || name).replace(/\.\w+$/, '');
    return { uri: saved.uri, name: `${base}.jpg`, mimeType: 'image/jpeg' };
  } catch {
    return toPicked(result, name);
  }
}

/**
 * A document photo (a civil ID's side) or a photo of work done, from the
 * photo library, uncropped. Null when cancelled.
 */
export async function pickPhoto(name = 'photo.jpg'): Promise<PickedImage | null> {
  return toPhoto(
    await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 }),
    name,
  );
}

/** The same from the camera; `front` for a selfie. */
export async function takePhoto(
  name = 'photo.jpg',
  options: { front?: boolean } = {},
): Promise<PickedImage | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    showPermissionDenied('camera');
    return null;
  }
  return toPhoto(
    await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      ...(options.front && { cameraType: ImagePicker.CameraType.front }),
    }),
    name,
  );
}
