import type { Request, Response } from 'express';
import * as service from "../services/product";
import logger from '../configs/logger';
import { isUuid, parseProductInput } from '../utils/validation';

export const createProduct = async (req: Request, res: Response) => {
    const { data, error } = parseProductInput(req.body);
    if (error) return res.status(400).json({ error });

    try {
        const product = await service.createProduct(data!);
        res.status(201).json(product);
    } catch (error) {
        logger.error(error, "Error creating product");
        res.status(500).json({ error: "Failed to create product" });
    }
};

export const getAllProducts = async (_req: Request, res: Response) => {
    try {
        const products = await service.getAllProducts();
        res.json(products);
    } catch (error) {
        logger.error(error, "Error fetching products");
        res.status(500).json({ error: "Failed to fetch products" });
    }
};

export const getProductById = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    if (!isUuid(id)) return res.status(400).json({ error: "Invalid product id" });

    try {
        const product = await service.getProductById(id);
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json(product);
    } catch (error) {
        logger.error(error, "Error fetching product");
        res.status(500).json({ error: "Failed to fetch product" });
    }
};

export const updateProduct = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    if (!isUuid(id)) return res.status(400).json({ error: "Invalid product id" });

    const { data, error } = parseProductInput(req.body, { partial: true });
    if (error) return res.status(400).json({ error });

    try {
        const product = await service.updateProduct(id, data!);
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json(product);
    } catch (error) {
        logger.error(error, "Error updating product");
        res.status(500).json({ error: "Failed to update product" });
    }
};

export const deleteProduct = async (req: Request, res: Response) => {
    const id = req.params.id as string;
    if (!isUuid(id)) return res.status(400).json({ error: "Invalid product id" });

    try {
        const product = await service.deleteProduct(id);
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json({ message: "Product deleted", product });
    } catch (error) {
        logger.error(error, "Error deleting product");
        res.status(500).json({ error: "Failed to delete product" });
    }
};

export const generateAIDescription = async (req: Request, res: Response) => {
    try {
        const { productId, productName, category, currentDescription } = req.body ?? {};

        if (!productId || !productName) {
            return res.status(400).json({ error: "productId and productName are required" });
        }

        const aiDescription = await service.generateProductDescription(
            productId,
            productName,
            category,
            currentDescription
        );

        res.json({
            productId,
            aiDescription,
            generatedAt: new Date().toISOString(),
        });
    } catch (error) {
        logger.error(error, "Error generating AI description");
        res.status(500).json({ error: "Failed to generate AI description" });
    }
};
