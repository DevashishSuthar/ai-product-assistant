import sharp from "sharp";

/** A problem with the uploaded file itself. `status` is what the API answers with. */
export class ImageError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ImageError";
    this.status = status;
  }
}

/** Decoded by content, not by file name or the client's mimetype. SVG is deliberately not allowed (it can carry scripts). */
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

const MIN_SIDE = 200;
// Decompression-bomb guard: a small file can describe a huge canvas. ~50 megapixels covers any phone.
const MAX_INPUT_PIXELS = 50_000_000;

const FULL = { width: 1200, height: 1500 };
const THUMB = { width: 400, height: 500 };

export interface ProcessedImage {
  full: Buffer;
  thumb: Buffer;
  /** Dimensions of the stored full-size image. */
  width: number;
  height: number;
}

/**
 * Validates an uploaded image and re-encodes it: auto-rotated from EXIF, metadata (incl. GPS)
 * stripped, resized to fit and converted to WebP. Returns the main image and a thumbnail.
 * Throws ImageError for anything that is not an acceptable image.
 */
export const processImage = async (input: Buffer): Promise<ProcessedImage> => {
  const open = () => sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });

  let meta: sharp.Metadata;
  try {
    meta = await open().metadata();
  } catch {
    throw new ImageError("That file is not a readable image");
  }

  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new ImageError("Use a JPEG, PNG, WebP or AVIF image");
  }
  if (!meta.width || !meta.height) throw new ImageError("That file is not a readable image");
  if (meta.width * meta.height > MAX_INPUT_PIXELS) {
    throw new ImageError("Image dimensions are too large (max about 50 megapixels)", 413);
  }
  if (Math.min(meta.width, meta.height) < MIN_SIDE) {
    throw new ImageError(`Image is too small: both sides must be at least ${MIN_SIDE}px`);
  }

  try {
    // .rotate() with no argument applies the EXIF orientation; sharp drops the metadata itself
    const render = (size: { width: number; height: number }, quality: number) =>
      open()
        .rotate()
        .resize({ ...size, fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });

    const [full, thumb] = await Promise.all([render(FULL, 82), render(THUMB, 75)]);
    return { full: full.data, thumb: thumb.data, width: full.info.width, height: full.info.height };
  } catch {
    throw new ImageError("That image could not be processed. Try exporting it as a JPEG or PNG.");
  }
};
