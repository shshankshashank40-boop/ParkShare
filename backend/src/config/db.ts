import mongoose from 'mongoose';
import { config } from './env.js';

export const connectDB = async (uri?: string): Promise<typeof mongoose> => {
  try {
    const conn = await mongoose.connect(uri || config.mongoUri);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[Database Error] Failed to connect to MongoDB:`, error);
    process.exit(1);
  }
};
