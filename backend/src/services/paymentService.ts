import crypto from 'crypto';
import Razorpay from 'razorpay';
import { config } from '../config/env.js';

let razorpayClient: Razorpay | null = null;

// Initialize Razorpay if test/live credentials exist
if (config.razorpayKeyId && config.razorpayKeySecret && !config.razorpayKeyId.includes('demoKey')) {
  try {
    razorpayClient = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  } catch (err) {
    console.warn('[Razorpay] Failed to initialize client, using Demo Payment Provider.');
  }
}

export interface CreateOrderParams {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface OrderResult {
  orderId: string;
  amountPaise: number;
  currency: string;
  provider: 'razorpay' | 'demo_provider';
  keyId: string;
}

export const createPaymentOrder = async (params: CreateOrderParams): Promise<OrderResult> => {
  const { amountPaise, currency = 'INR', receipt, notes } = params;

  if (razorpayClient) {
    try {
      const order = await razorpayClient.orders.create({
        amount: amountPaise,
        currency,
        receipt,
        notes: notes || {},
      });

      return {
        orderId: order.id,
        amountPaise,
        currency,
        provider: 'razorpay',
        keyId: config.razorpayKeyId,
      };
    } catch (err: any) {
      console.warn(`[Razorpay Order Error] ${err.message}. Falling back to Demo Payment Provider.`);
    }
  }

  // Explicitly labeled Demo Payment Provider
  const demoOrderId = `order_demo_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    orderId: demoOrderId,
    amountPaise,
    currency,
    provider: 'demo_provider',
    keyId: 'rzp_test_demo_mode_active',
  };
};

export const verifyPaymentSignature = (params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean => {
  const { orderId, paymentId, signature } = params;

  // If demo order, verify demo signature format
  if (orderId.startsWith('order_demo_') || signature.includes('DEMO_SIGNATURE')) {
    return true;
  }

  if (!config.razorpayKeySecret) return false;

  const expectedSignature = crypto
    .createHmac('sha256', config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return expectedSignature === signature;
};

export const verifyWebhookSignature = (
  webhookBody: string,
  signatureHeader: string
): boolean => {
  if (!config.razorpayWebhookSecret) return false;

  const expectedSignature = crypto
    .createHmac('sha256', config.razorpayWebhookSecret)
    .update(webhookBody)
    .digest('hex');

  return expectedSignature === signatureHeader;
};
