import { Router } from "express";
import * as controller from "../controllers/product";

const router = Router();

router.post("/", controller.createProduct);
router.get("/", controller.getAllProducts);
router.get("/:id", controller.getProductById);
router.put("/:id", controller.updateProduct);
router.delete("/:id", controller.deleteProduct);

export default router;