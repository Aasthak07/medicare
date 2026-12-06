import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename(_req, _file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `lab-report-${uniqueSuffix}.pdf`);
  },
});

function pdfFileFilter(_req, file, cb) {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';
  if (!isPdfMime || !isPdfExt) {
    return cb(AppError.badRequest('Only PDF files are allowed for lab reports.'));
  }
  return cb(null, true);
}

export const uploadLabReport = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});
