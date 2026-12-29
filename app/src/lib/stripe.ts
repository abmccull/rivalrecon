import { Stripe, loadStripe } from '@stripe/stripe-js';
import { logger } from '@/lib/logger';

// Using the singleton pattern to ensure we only create one instance of Stripe
let stripePromise: Promise<Stripe | null>;

/**
 * Get a reference to the Stripe client SDK
 * This function will log any issues with the Stripe configuration
 */
const getStripe = () => {
  if (!stripePromise) {
    // Make sure the key is defined
    const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    
    if (!key) {
      logger.error('Stripe publishable key is missing. Check your environment variables.');
      return Promise.resolve(null);
    }
    
    try {
      // Use key with pk_ prefix validation
      if (!key.startsWith('pk_')) {
        logger.warn('Stripe key may be invalid - should start with pk_');
      }
      
      stripePromise = loadStripe(key);
    } catch (error) {
      logger.error('Failed to initialize Stripe:', error);
      return Promise.resolve(null);
    }
  }
  
  return stripePromise;
};

export default getStripe;
