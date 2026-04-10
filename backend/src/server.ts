import express from "express";
import cors from "cors";

import { initializeDatabase } from "./configs/db";
import { NODE_ENV, PORT } from "./configs/env";
import routes from "./routes/index";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Import routes
app.use('/api', routes);

// Test route
app.get("/", (req, res) => {
  res.send("API is running 🚀");
});

app.get('/health', (_req, res) => {
  res.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    provider:  process.env.AI_PROVIDER ?? 'anthropic',
    version:   '1.0.0',
  })
});
 
// 404 handler — catches any route not matched above
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' })
});

const startServer = async () => {
  const dbReady = await initializeDatabase();

  if (!dbReady) {
    console.warn('⚠️  Starting server without confirmed database state...');
    console.warn('   Some features may not work properly');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`📍 Environment: ${NODE_ENV}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/health`);
    console.log(`📡 API endpoint: http://localhost:${PORT}/api`);
  });
};

startServer();