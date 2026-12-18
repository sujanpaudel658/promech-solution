import path from 'path';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    const mime = String(file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIME.has(mime) || ALLOWED_EXT.has(ext)) return cb(null, true);
    cb(ApiError.badRequest('Only JPEG, PNG, WEBP or GIF images are allowed (max 5 MB). iPhone HEIC photos need to be saved as JPEG first.'));
  },
});

export default upload;
