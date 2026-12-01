import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

export const upload_dir = path.resolve(process.cwd(), config.uploadDir);
export const stores_dir = path.join(upload_dir, 'stores');
export const avatars_dir = path.join(upload_dir, 'avatars');

[stores_dir, avatars_dir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const allowed_types: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, file, cb) => cb(null, file.fieldname === 'avatar' ? avatars_dir : stores_dir),
  filename: (_req, file, cb) => cb(null, `${uuidv4()}${allowed_types[file.mimetype] ?? ''}`),
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxFileSize, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (allowed_types[file.mimetype]) cb(null, true);
    else cb(new AppError('INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed', 400));
  },
});

export const store_image_upload = upload.single('image');
export const avatar_upload = upload.single('avatar');

export function remove_upload(url: string | null | undefined) {
  if (!url || !url.startsWith('/uploads/')) return;
  const target = path.join(upload_dir, url.slice('/uploads/'.length));
  if (target.startsWith(upload_dir) && fs.existsSync(target)) fs.unlinkSync(target);
}
