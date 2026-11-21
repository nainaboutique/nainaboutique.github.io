/**
 * Naina Boutique Admin — Supabase Storage Image Manager
 * Uploads images to 'product-images' bucket with validation and progress handling.
 */

import { getClient, isConfigured } from '../../js/supabase.js';

const BUCKET_NAME = 'product-images';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadProductImage(file, onProgress = null) {
  if (!file) throw new Error('No image file selected.');

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Invalid file format. Please upload JPG, PNG, or WebP images only.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Image size exceeds 5MB limit. Please compress or select a smaller image.');
  }

  // If Supabase is not configured, convert to Data URL for demo preview
  if (!isConfigured()) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image file locally.'));
      reader.readAsDataURL(file);
    });
  }

  const sb = await getClient();
  const fileExt = file.name.split('.').pop();
  const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `products/${Date.now()}-${cleanName}`;

  if (onProgress) onProgress(30);

  const { data, error } = await sb.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true
    });

  if (error) {
    throw new Error(`Image upload failed: ${error.message}`);
  }

  if (onProgress) onProgress(80);

  // Retrieve public URL
  const { data: { publicUrl } } = sb.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  if (onProgress) onProgress(100);

  return publicUrl;
}
