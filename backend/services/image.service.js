import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import env from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const publicBase = () => (env.clientUrl || '').replace(/\/$/, '');

const toPublicUrl = (relativePath) => {
  const base = publicBase();
  return base ? `${base}${relativePath}` : relativePath;
};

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
  const ext = EXT[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.img';
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  const relative = `/uploads/${name}`;
  return { url: toPublicUrl(relative), publicId: `local:${name}` };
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
