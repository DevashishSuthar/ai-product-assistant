import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { PUBLIC_BASE_URL, UPLOAD_DIR } from "../configs/env";
import { isUuid } from "../utils/validation";

export type ImageVariant = "full" | "thumb";

/**
 * Where product image files live. Controllers only talk to this interface, so moving from local
 * disk to S3 / R2 / Cloudinary means writing another driver and exporting it as `imageStorage`:
 * nothing else changes. The database stores only the image id; URLs are derived from it.
 */
export interface ImageStorage {
  save(id: string, variant: ImageVariant, data: Buffer): Promise<void>;
  /** Deletes every variant of an image. Missing files are not an error. */
  remove(id: string): Promise<void>;
  url(id: string, variant: ImageVariant): string;
}

const VARIANTS: ImageVariant[] = ["full", "thumb"];

/** products/<id>.webp and products/<id>-thumb.webp. Ids are server-generated UUIDs only. */
export const imageKey = (id: string, variant: ImageVariant) =>
  `products/${variant === "thumb" ? `${id}-thumb` : id}.webp`;

const assertId = (id: string) => {
  // Everything that ends up in a file path must be a UUID: no "..", no slashes, nothing else.
  if (!isUuid(id)) throw new Error("Invalid image id");
};

export const createLocalImageStorage = (rootDir: string, baseUrl: string): ImageStorage => ({
  async save(id, variant, data) {
    assertId(id);
    const target = join(rootDir, imageKey(id, variant));
    await mkdir(dirname(target), { recursive: true });
    // Write to a temp file and rename, so a crash never leaves a half-written image behind
    const tmp = `${target}.${process.pid}.tmp`;
    try {
      await writeFile(tmp, data);
      await rename(tmp, target);
    } catch (err) {
      await rm(tmp, { force: true }).catch(() => {});
      throw err;
    }
  },

  async remove(id) {
    assertId(id);
    await Promise.all(VARIANTS.map((v) => rm(join(rootDir, imageKey(id, v)), { force: true })));
  },

  url(id, variant) {
    return `${baseUrl}/uploads/${imageKey(id, variant)}`;
  },
});

export const imageStorage: ImageStorage = createLocalImageStorage(UPLOAD_DIR, PUBLIC_BASE_URL);
