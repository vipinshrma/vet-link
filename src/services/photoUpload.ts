import Constants from 'expo-constants';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { supabase } from '../config/supabase';

// Photos are shown at most ~100pt wide, so 800px is plenty for retina screens
// and keeps each upload around 100 KB instead of the camera's multi-MB original.
const MAX_WIDTH = 800;
const JPEG_QUALITY = 0.7;

const bucket = (): string =>
  (Constants.expoConfig?.extra as any)?.SUPABASE_STORAGE_BUCKET || 'vet-connect-media';

/**
 * Resize a local image to MAX_WIDTH, save it as JPEG, upload it to the media
 * bucket as `<prefix>-<timestamp>.jpg`, and return its public URL and path.
 * Every photo upload in the app goes through here.
 */
export async function uploadPhoto(
  prefix: string,
  localUri: string
): Promise<{ publicUrl: string; path: string }> {
  const context = ImageManipulator.manipulate(localUri);
  context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const resized = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });

  const response = await fetch(resized.uri);
  if (!response.ok) {
    throw new Error(`Failed to read resized image: ${response.statusText}`);
  }
  const body = await response.arrayBuffer();
  if (body.byteLength === 0) {
    throw new Error('Image file is empty or corrupted');
  }

  const filePath = `${prefix}-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from(bucket())
    .upload(filePath, body, { contentType: 'image/jpeg', upsert: true });
  if (error) {
    throw new Error(`Failed to upload photo: ${error.message}`);
  }

  const { publicUrl } = supabase.storage.from(bucket()).getPublicUrl(filePath).data;
  return { publicUrl, path: filePath };
}

/** Delete an uploaded photo, e.g. when saving its URL to the database failed. */
export async function removePhoto(path: string): Promise<void> {
  await supabase.storage.from(bucket()).remove([path]);
}

/** Delete every photo the signed-in person uploaded. Row security limits the list to their own files. */
export async function removeAllMyPhotos(): Promise<void> {
  const files = supabase.storage.from(bucket());
  for (;;) {
    const { data, error } = await files.list('', { limit: 100 });
    if (error) throw new Error(`Failed to list photos: ${error.message}`);
    if (!data?.length) return;
    const { data: removed, error: removeError } = await files.remove(data.map((file) => file.name));
    if (removeError) throw new Error(`Failed to delete photos: ${removeError.message}`);
    // Nothing deleted would mean looping on the same files forever.
    if (!removed?.length) throw new Error('Failed to delete photos');
  }
}
