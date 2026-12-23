import type { RequestHandler } from "express";
import multer from "multer";

import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from "../configs/env";

// Files are held in memory (capped below) because sharp re-encodes them before anything touches disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 5, parts: 8 },
});

/** Accepts ONE file in the multipart field "image" and turns multer errors into clean JSON responses. */
export const uploadImage: RequestHandler = (req, res, next) => {
  upload.single("image")(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ error: `Image is too large (max ${MAX_IMAGE_MB} MB)` });
        return;
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        res.status(400).json({ error: 'Send exactly one file in a field named "image"' });
        return;
      }
      res.status(400).json({ error: "Invalid upload" });
      return;
    }
    next(err);
  });
};
