import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { UPLOAD_DIR } from '../config/paths.js';
import { protect, allowRoles } from '../middleware/auth.js';
import { httpError } from '../utils/httpError.js';

// Images are saved on the server's disk (server/uploads). For hosting later, swap this for Cloudinary.
const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(png|jpe?g|webp)$/.test(file.mimetype) ? cb(null, true) : cb(httpError(400, 'Only PNG, JPG or WEBP images')),
});

const router = Router();
router.post('/', protect, allowRoles('seller'), upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an image' });
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});
export default router;
