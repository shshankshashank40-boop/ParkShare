import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { cleanupExpiredHolds } from './services/bookingEngine.js';

const startServer = async () => {
  await connectDB();
  const app = createApp();

  const server = app.listen(config.port, () => {
    console.log(`====================================================`);
    console.log(`🚀 ParkShare Server Running on Port ${config.port}`);
    console.log(`🌐 Health Check: http://localhost:${config.port}/api/health`);
    console.log(`📚 Swagger Docs: http://localhost:${config.port}/api-docs`);
    console.log(`🔧 Mode: ${config.nodeEnv}`);
    console.log(`====================================================`);
  });

  // Scheduled Background Worker: cleans up expired reservation holds every 60 seconds
  const cleanupTimer = setInterval(async () => {
    try {
      const cleaned = await cleanupExpiredHolds();
      if (cleaned > 0) {
        console.log(`[Background Worker] Cleaned up ${cleaned} expired reservation holds.`);
      }
    } catch (err: any) {
      console.error('[Background Worker Error]', err.message);
    }
  }, 60 * 1000);

  const gracefulShutdown = () => {
    console.log('\n[Server] Shutting down gracefully...');
    clearInterval(cleanupTimer);
    server.close(() => {
      console.log('[Server] HTTP connections closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
};

startServer().catch((err) => {
  console.error('[Fatal Error] Failed to start server:', err);
  process.exit(1);
});
