import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

import { MAX_IMAGES_PER_PRODUCT } from "../configs/env";
import logger from "../configs/logger";
import * as service from "../services/product";
import { imageStorage } from "../services/imageStorage";
import { ImageError, processImage } from "../services/imageProcessing";
import { toProductDto } from "../utils/productDto";
import { isUuid } from "../utils/validation";

/** Runs before multer so a bad id is rejected without buffering the upload. */
export const requireProductId = (req: Request, res: Response, next: NextFunction) => {
    if (!isUuid(req.params.id)) {
        res.status(400).json({ error: "Invalid product id" });
        return;
    }
    next();
};

const removeFilesQuietly = (imageId: string) =>
    imageStorage.remove(imageId).catch((error) => logger.warn(error, `Could not delete image files for ${imageId}`));

/** Used by deleteProduct: the DB row is already gone, so files are cleaned up best-effort. */
export const removeAllImageFiles = (imageIds: string[] | null | undefined) =>
    Promise.all((imageIds ?? []).map(removeFilesQuietly));

const tooMany = (res: Response) =>
    res.status(409).json({ error: `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images` });

export const uploadProductImage = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'Attach an image in the "image" field' });

    let imageId: string | undefined;
    try {
        const existing = await service.getProductById(id);
        if (!existing) return res.status(404).json({ error: "Product not found" });
        if (existing.images.length >= MAX_IMAGES_PER_PRODUCT) return tooMany(res);

        const processed = await processImage(file.buffer);

        imageId = randomUUID();
        await imageStorage.save(imageId, "full", processed.full);
        await imageStorage.save(imageId, "thumb", processed.thumb);

        const updated = await service.appendProductImage(id, imageId, MAX_IMAGES_PER_PRODUCT);
        if (!updated) {
            // The product was deleted, or filled up, between the check above and now
            await removeFilesQuietly(imageId);
            const again = await service.getProductById(id);
            return again ? tooMany(res) : res.status(404).json({ error: "Product not found" });
        }

        res.status(201).json(toProductDto(updated));
    } catch (error) {
        if (imageId) await removeFilesQuietly(imageId);
        if (error instanceof ImageError) return res.status(error.status).json({ error: error.message });
        logger.error(error, "Error uploading product image");
        res.status(500).json({ error: "Failed to upload image" });
    }
};

export const deleteProductImage = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const imageId = req.params.imageId as string;
    if (!isUuid(imageId)) return res.status(400).json({ error: "Invalid image id" });

    try {
        const updated = await service.removeProductImage(id, imageId);
        if (!updated) {
            const product = await service.getProductById(id);
            return res.status(404).json({ error: product ? "Image not found" : "Product not found" });
        }
        // Database first: a leftover file is harmless, a dangling database id would show a broken image
        await removeFilesQuietly(imageId);
        res.json(toProductDto(updated));
    } catch (error) {
        logger.error(error, "Error deleting product image");
        res.status(500).json({ error: "Failed to delete image" });
    }
};

export const reorderProductImages = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const order: unknown = req.body?.order;

    if (
        !Array.isArray(order) ||
        order.length > MAX_IMAGES_PER_PRODUCT ||
        !order.every((v): v is string => isUuid(v)) ||
        new Set(order).size !== order.length
    ) {
        return res.status(400).json({ error: '"order" must be an array of unique image ids' });
    }

    try {
        const result = await service.setProductImageOrder(id, order);
        if (result.kind === "missing") return res.status(404).json({ error: "Product not found" });
        if (result.kind === "mismatch") {
            return res.status(409).json({ error: "The product's images changed. Reload and try again" });
        }
        res.json(toProductDto(result.product));
    } catch (error) {
        logger.error(error, "Error reordering product images");
        res.status(500).json({ error: "Failed to reorder images" });
    }
};
