import Stripe from 'stripe';
import env, { verifyServerEnv, isServer } from './env-config';
import { logger } from '@/lib/logger';

/**
 * Server-side Stripe instance
 * This should only be used in server components or API routes
 */

// Security check: This file should never be imported on the client side
if (!isServer()) {
  logger.error('SECURITY ERROR: stripe-server.ts should only be imported in server components');
  throw new Error('stripe-server.ts can only be used in a server environment');
}

// Verify Stripe secret key is available
const hasValidKey = verifyServerEnv(['stripe.secretKey']);

if (!hasValidKey) {
  // Add more diagnostics for better developer experience
  logger.error('CRITICAL ERROR: No valid Stripe secret key found in environment variables');
  logger.error('Please ensure STRIPE_SECRET_KEY is defined in your .env file');
  logger.error('Available environment variables:', Object.keys(process.env).filter(key => key.includes('STRIPE')));
}

// Initialize Stripe with strict type checking for API version
const stripe = new Stripe(env.stripe.secretKey || 'missing_key', {
  apiVersion: '2025-04-30.basil', // Use the latest compatible API version
  appInfo: {
    name: 'RivalRecon',
    version: '1.0.0',
  },
});

export default stripe;

// Add a helpful function to validate Stripe configuration
export function isStripeConfigured(): boolean {
  return !!env.stripe.secretKey && env.stripe.secretKey.startsWith('sk_');
}
