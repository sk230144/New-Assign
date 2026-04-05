import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const sourceDir = path.join(env.uploadDir, 'source');
const processedDir = path.join(env.uploadDir, 'processed');

fs.mkdirSync(sourceDir, { recursive: true });
fs.mkdirSync(processedDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, sourceDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const allowedMimeTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];

export const uploadVideo = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      cb(new ApiError(400, 'Only MP4, WEBM, OGG, and MOV files are allowed'));
      return;
    }

    cb(null, true);
  },
});
