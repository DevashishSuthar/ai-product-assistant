import { Router } from "express";
import {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    generateAIDescription
} from "../controllers/product";
import { generationLimiter } from "../middleware/rateLimit";

const router = Router();

router.post("/", createProduct);
router.get("/", getAllProducts);
router.post("/ai/generate-description", generationLimiter(), generateAIDescription);
router.get("/:id", getProductById);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;