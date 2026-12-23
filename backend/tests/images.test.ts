import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ImageError, processImage } from "../src/services/imageProcessing";
import { createLocalImageStorage } from "../src/services/imageStorage";

const ID = "0f8b6a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 30, b: 30 } } }).png().toBuffer();

describe("processImage", () => {
  it("re-encodes to WebP, scales big images down and makes a thumbnail", async () => {
    const out = await processImage(await png(3000, 4000));
    const full = await sharp(out.full).metadata();
    const thumb = await sharp(out.thumb).metadata();

    expect(full.format).toBe("webp");
    expect(Math.max(full.width!, full.height!)).toBeLessThanOrEqual(1500);
    expect(full.width).toBeLessThanOrEqual(1200);
    expect(thumb.format).toBe("webp");
    expect(thumb.width).toBeLessThanOrEqual(400);
    expect(thumb.height).toBeLessThanOrEqual(500);
    expect(out.width).toBe(full.width);
  });

  it("never enlarges a small image", async () => {
    const out = await processImage(await png(600, 800));
    const full = await sharp(out.full).metadata();
    expect(full.width).toBe(600);
    expect(full.height).toBe(800);
  });

  it("applies the EXIF orientation and strips metadata", async () => {
    // 600x400 pixels tagged "rotate 90°" must come out as 400x600, with no EXIF left
    const tagged = await sharp(await png(600, 400)).withExif({ IFD0: { Copyright: "secret" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const out = await processImage(tagged);
    const meta = await sharp(out.full).metadata();
    expect([meta.width, meta.height]).toEqual([400, 600]);
    expect(meta.exif).toBeUndefined();
  });

  it("rejects files that are not images", async () => {
    await expect(processImage(Buffer.from("hello, definitely not an image"))).rejects.toBeInstanceOf(ImageError);
  });

  it("rejects SVG, even though it is an image format", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><script>alert(1)</script></svg>');
    await expect(processImage(svg)).rejects.toMatchObject({ status: 400, message: expect.stringContaining("JPEG") });
  });

  it("rejects images that are too small", async () => {
    await expect(processImage(await png(100, 100))).rejects.toMatchObject({ status: 400 });
  });
});

describe("local image storage", () => {
  let root: string;
  beforeAll(async () => { root = await mkdtemp(join(tmpdir(), "img-test-")); });
  afterAll(async () => { await rm(root, { recursive: true, force: true }); });

  it("saves both variants, builds URLs and removes everything", async () => {
    const storage = createLocalImageStorage(root, "http://api.test");
    await storage.save(ID, "full", Buffer.from("full"));
    await storage.save(ID, "thumb", Buffer.from("thumb"));

    expect((await readdir(join(root, "products"))).sort()).toEqual([`${ID}-thumb.webp`, `${ID}.webp`]);
    expect(storage.url(ID, "full")).toBe(`http://api.test/uploads/products/${ID}.webp`);
    expect(storage.url(ID, "thumb")).toBe(`http://api.test/uploads/products/${ID}-thumb.webp`);

    await storage.remove(ID);
    expect(await readdir(join(root, "products"))).toEqual([]);
    await expect(storage.remove(ID)).resolves.toBeUndefined(); // already gone is fine
  });

  it("refuses ids that are not UUIDs (path traversal)", async () => {
    const storage = createLocalImageStorage(root, "http://api.test");
    await expect(storage.save("../../etc/passwd", "full", Buffer.from("x"))).rejects.toThrow("Invalid image id");
    await expect(storage.remove("..")).rejects.toThrow("Invalid image id");
    await expect(stat(join(root, "..", "etc"))).rejects.toBeTruthy();
  });
});
