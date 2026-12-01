import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/parkshare',
  jwtSecret: process.env.JWT_SECRET || 'super_secret_parkshare_jwt_key_32chars_minimum!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demoKeyParkShare123',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demoParkShare456',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || 'demo_webhook_secret_789',
  platformCommissionPercent: parseFloat(process.env.PLATFORM_COMMISSION_PERCENT || '15'),
  reservationHoldMinutes: 10,
  defaultBufferMinutes: 30,
  slotBlockMinutes: 15,
};
