import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';

import { config } from './config/env.js';
import { swaggerDocument } from './docs/swagger.js';
import authRoutes from './routes/authRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import parkingRoutes from './routes/parkingRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import guardRoutes from './routes/guardRoutes.js';
import corporateRoutes from './routes/corporateRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import driverRoutes from './routes/driverRoutes.js';

export const createApp = (): express.Application => {
  const app = express();

  // Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // relax for development & Swagger UI
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS configuration
  const allowedOrigins = [
    config.corsOrigin,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, true); // Allow during local development
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-razorpay-signature'],
    })
  );

  // Rate Limiting (100 req per minute per IP, skip in tests)
  if (config.nodeEnv !== 'test') {
    app.use(
      '/api/',
      rateLimit({
        windowMs: 60 * 1000,
        max: 300,
        standardHeaders: true,
        legacyHeaders: false,
        message: { success: false, message: 'Too many requests. Please try again shortly.' },
      })
    );
  }

  // Parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      service: 'ParkShare Smart Parking Marketplace API',
      version: '1.0.0',
      uptime: process.uptime(),
      environment: config.nodeEnv,
    });
  });

  // Swagger Documentation
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // Postman Collection JSON export
  app.get('/api/postman-collection', (req: Request, res: Response) => {
    const postmanCollection = {
      info: {
        name: 'ParkShare API Collection',
        description: 'Postman collection for ParkShare Smart Peer-to-Peer Parking Marketplace',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      },
      item: [
        {
          name: 'Health Check',
          request: { method: 'GET', url: 'http://localhost:5000/api/health' },
        },
        {
          name: 'Search Parking',
          request: {
            method: 'GET',
            url: 'http://localhost:5000/api/parking/search?area=koramangala&vehicleType=sedan',
          },
        },
        {
          name: 'Register User',
          request: {
            method: 'POST',
            url: 'http://localhost:5000/api/auth/register',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                name: 'Test Driver',
                email: 'driver@test.com',
                password: 'password123',
                phone: '9876543210',
                roles: ['driver'],
              }),
            },
          },
        },
        {
          name: 'Login User',
          request: {
            method: 'POST',
            url: 'http://localhost:5000/api/auth/login',
            header: [{ key: 'Content-Type', value: 'application/json' }],
            body: {
              mode: 'raw',
              raw: JSON.stringify({
                email: 'driver@test.com',
                password: 'password123',
              }),
            },
          },
        },
      ],
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="parkshare-postman-collection.json"');
    res.json(postmanCollection);
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/parking', parkingRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/guards', guardRoutes);
  app.use('/api/corporate', corporateRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/owner', ownerRoutes);
  app.use('/api/driver', driverRoutes);

  // 404 Handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Centralized Error Handler
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(`[Unhandled Error] ${req.method} ${req.url}:`, err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error',
      error: config.nodeEnv === 'development' ? err.stack : undefined,
    });
  });

  return app;
};
