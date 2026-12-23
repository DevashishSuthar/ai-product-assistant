import { Router } from "express";
import {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    generateAIDescription
} from "../controllers/product";
import {
    deleteProductImage,
    reorderProductImages,
    requireProductId,
    uploadProductImage
} from "../controllers/productImage";
import { generationLimiter, uploadLimiter } from "../middleware/rateLimit";
import { uploadImage } from "../middleware/upload";

const router = Router();

router.post("/", createProduct);
router.get("/", getAllProducts);
router.post("/ai/generate-description", generationLimiter(), generateAIDescription);
router.get("/:id", getProductById);

// Images are managed through their own endpoints (never through PUT /:id) so a photo change
// does not trigger re-embedding.
router.post("/:id/images", requireProductId, uploadLimiter(), uploadImage, uploadProductImage);
router.put("/:id/images/order", requireProductId, reorderProductImages);
router.delete("/:id/images/:imageId", requireProductId, deleteProductImage);

router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;