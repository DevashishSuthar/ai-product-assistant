import { Router } from "express";

import productRoutes from "./product";
import adminRoutes from "./admin";
import aiRoutes from "./ai";
import debugRoutes from "./debug";
import chatlogRoutes from "./chatlog";

const router = Router();

router.use("/products",   productRoutes);
router.use("/admin",      adminRoutes);
router.use("/ai",         aiRoutes);
router.use("/debug",      debugRoutes);
router.use("/chat-logs",  chatlogRoutes);

export default router;