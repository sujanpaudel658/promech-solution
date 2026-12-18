import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const uploadToCloudinary = (file, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `promech-solution/${folder}`, resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id })),
    );
    stream.end(file.buffer);
  });

const saveLocally = async (file) => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] || '.img'}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
};

export const storeImages = (files, folder = 'products') =>
  Promise.all(files.map((f) => (isCloudinaryConfigured ? uploadToCloudinary(f, folder) : saveLocally(f))));

export const deleteImage = async (publicId) => {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) {
      const name = path.basename(publicId.slice(6));
      await fs.unlink(path.join(UPLOAD_DIR, name));
    } else if (isCloudinaryConfigured) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (err) {
    console.warn('[image] Could not delete image', publicId, err.message);
  }
};
