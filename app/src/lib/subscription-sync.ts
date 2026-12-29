import stripe from './stripe-server';
import type Stripe from 'stripe';
import { logger } from '@/lib/logger';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

// Cache timeout settings
const CACHE_TTL = process.env.NODE_ENV === 'production' ? 60 * 5 * 1000 : 0; // 5 minutes in production, 0 in dev

// Type for retry options
type RetryOptions = {
  maxRetries: number;
  delayMs: number;
  backoffFactor: number;
};

// Default retry options
const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxRetries: process.env.NODE_ENV === 'production' ? 3 : 1,
  delayMs: 1000, // Start with 1 second delay
  backoffFactor: 2 // Double the delay after each retry
};

/**
 * A function that implements a retry mechanism with exponential backoff
 * @param fn The function to retry
 * @param options Retry options
 * @returns The result of the function, or throws an error if all retries fail
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = DEFAULT_RETRY_OPTIONS
): Promise<T> {
  let lastError: Error | null = null;
  let delay = options.delayMs;
  
  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      // If not the first attempt, log retry information
      if (attempt > 0) {
        logger.info(`Retry attempt ${attempt}/${options.maxRetries} after ${delay}ms delay`);
      }
      
      // Attempt to execute the function
      return await fn();
    } catch (error: unknown) {
      // Save the error
      if (error instanceof Error) {
        lastError = error;
      } else {
        lastError = new Error(String(error));
      }
      
      // If this was the last attempt, don't delay
      if (attempt === options.maxRetries) {
        break;
      }
      
      // Wait before the next retry
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Increase delay for next retry
      delay = delay * options.backoffFactor;
    }
  }
  
  // If we got here, all retries failed
  if (lastError) {
    throw lastError;
  }
  
  // This line should be unreachable
  throw new Error('Unexpected error in retry mechanism');
}

/**
 * Syncs a single user's subscription data with Stripe
 * @param userId The Supabase user ID
 * @param force Force sync even if recently synced
 * @returns Object with success status and message
 */
export async function syncUserSubscription(userId: string, force = false) {
  // Track performance metrics in production
  const startTime = performance.now();
  try {
    // First get the user's subscription record from our database
    const { data: subscriptionData, error: subscriptionError } = await getSupabaseAdmin()
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (subscriptionError) {
      logger.error(`Error fetching subscription for user ${userId}:`, subscriptionError);
      return { success: false, message: `Database error: ${subscriptionError.message}` };
    }
    
    if (!subscriptionData) {
      return { success: false, message: `No subscription found for user ${userId}` };
    }
    
    if (!subscriptionData.stripe_subscription_id) {
      return { success: false, message: `User ${userId} has no Stripe subscription ID` };
    }
    
    // Set up a last sync timestamp to prevent excessive Stripe API calls
    const lastSyncKey = `subscription_sync:${userId}`;
    
    // Check if we've recently synced this subscription
    if (!force && process.env.NODE_ENV === 'production' && CACHE_TTL > 0) {
      const { data: syncData } = await getSupabaseAdmin()
        .from('sync_timestamps')
        .select('last_sync_at')
        .eq('key', lastSyncKey)
        .maybeSingle();
        
      if (syncData) {
        const lastSyncTime = new Date(syncData.last_sync_at).getTime();
        const now = Date.now();
        
        // If we've synced recently, return cached result
        if (now - lastSyncTime < CACHE_TTL) {
          logger.debug(`Using cached subscription data for user ${userId}, last synced ${Math.round((now - lastSyncTime) / 1000)}s ago`);
          return { 
            success: true, 
            message: `Using cached data for user ${userId}`,
            cached: true
          };
        }
      }
    }
    
    // Get the latest subscription data directly from Stripe
    try {
      logger.debug(`Fetching subscription ${subscriptionData.stripe_subscription_id} from Stripe`);
      // Retrieve subscription with retry for better reliability in production
      const stripeSubscription = await withRetry(
        async () => {
          logger.debug(`Attempting to fetch subscription ${subscriptionData.stripe_subscription_id} from Stripe`);
          return await stripe.subscriptions.retrieve(subscriptionData.stripe_subscription_id) as unknown;
        }
      );

      // Define the expected shape for StripeSubscription
      interface StripeSubscription {
        id?: string;
        status?: string;
        current_period_start?: number;
        current_period_end?: number;
        trial_start?: number;
        trial_end?: number;
        cancel_at?: number;
        canceled_at?: number;
        [key: string]: unknown;
      }

      // Type guard for Stripe.Subscription (basic shape check)
      function isStripeSubscription(obj: unknown): obj is Stripe.Subscription {
        return (
          typeof obj === 'object' &&
          obj !== null &&
          'id' in obj && typeof (obj as { id?: unknown }).id === 'string' &&
          'status' in obj && typeof (obj as { status?: unknown }).status === 'string'
        );
      }

      if (!isStripeSubscription(stripeSubscription)) {
        logger.error('Stripe subscription response is not valid:', stripeSubscription);
        return { success: false, message: 'Invalid Stripe subscription response', data: stripeSubscription };
      }

      // Log the retrieved data
      logger.debug('Retrieved subscription data from Stripe:');
      // Stripe API returns snake_case keys at runtime, but TypeScript types use camelCase.
      // Suppress lint for these lines as this is the only safe way to access runtime data.
      // Stripe returns runtime data with snake_case keys; we must cast via unknown for correct property access
logger.debug(JSON.stringify({
        id: (stripeSubscription as unknown as StripeSubscription).id,
        status: (stripeSubscription as unknown as StripeSubscription).status,
        
        current_period_start: (stripeSubscription as unknown as StripeSubscription).current_period_start,
        
        current_period_end: (stripeSubscription as unknown as StripeSubscription).current_period_end,
        
        trial_start: (stripeSubscription as unknown as StripeSubscription).trial_start,
        
        trial_end: (stripeSubscription as unknown as StripeSubscription).trial_end,
        
        cancel_at: (stripeSubscription as unknown as StripeSubscription).cancel_at,
        
        canceled_at: (stripeSubscription as unknown as StripeSubscription).canceled_at,
      }, null, 2));
      
      // Prepare update data
      // Stripe API returns snake_case keys at runtime, but TypeScript types use camelCase.
      // Suppress lint for these lines as this is the only safe way to access runtime data.
      const updateData = {
        status: stripeSubscription.status,
        
        // Stripe API returns runtime snake_case keys, so we convert Subscription to StripeSubscription via unknown
        current_period_start: (stripeSubscription as unknown as StripeSubscription)?.current_period_start !== undefined && (stripeSubscription as unknown as StripeSubscription)?.current_period_start !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.current_period_start! * 1000).toISOString()
        : null,
        
        current_period_end: (stripeSubscription as unknown as StripeSubscription)?.current_period_end !== undefined && (stripeSubscription as unknown as StripeSubscription)?.current_period_end !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.current_period_end! * 1000).toISOString()
        : null,
        
        trial_start: (stripeSubscription as unknown as StripeSubscription)?.trial_start !== undefined && (stripeSubscription as unknown as StripeSubscription)?.trial_start !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.trial_start! * 1000).toISOString()
        : null,
        
        trial_end: (stripeSubscription as unknown as StripeSubscription)?.trial_end !== undefined && (stripeSubscription as unknown as StripeSubscription)?.trial_end !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.trial_end! * 1000).toISOString()
        : null,
        
        cancel_at: (stripeSubscription as unknown as StripeSubscription)?.cancel_at !== undefined && (stripeSubscription as unknown as StripeSubscription)?.cancel_at !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.cancel_at! * 1000).toISOString()
        : null,
        
        canceled_at: (stripeSubscription as unknown as StripeSubscription)?.canceled_at !== undefined && (stripeSubscription as unknown as StripeSubscription)?.canceled_at !== null
        ? new Date((stripeSubscription as unknown as StripeSubscription)!.canceled_at! * 1000).toISOString()
        : null,
        updated_at: new Date().toISOString()
      };

      // Update the subscription in our database
      const { error: updateError } = await getSupabaseAdmin()
        .from('subscriptions')
        .update(updateData)
        .eq('id', subscriptionData.id);
        
      // Update the last sync timestamp
      if (process.env.NODE_ENV === 'production') {
        await getSupabaseAdmin()
          .from('sync_timestamps')
          .upsert({
            key: lastSyncKey,
            last_sync_at: new Date().toISOString(),
            metadata: { subscription_id: subscriptionData.stripe_subscription_id }
          });
      }
      
      if (updateError) {
        logger.error(`Error updating subscription for user ${userId}:`, updateError);
        return { success: false, message: `Database update error: ${updateError.message}` };
      }
      
      // Calculate performance metrics
      const endTime = performance.now();
      const syncDuration = Math.round(endTime - startTime);
      
      return { 
        success: true, 
        message: `Successfully synced subscription ${stripeSubscription.id} for user ${userId}`,
        performanceMs: syncDuration,
        data: {
          before: {
            status: subscriptionData.status,
            current_period_start: subscriptionData.current_period_start,
            current_period_end: subscriptionData.current_period_end,
            trial_start: subscriptionData.trial_start,
            trial_end: subscriptionData.trial_end,
          }
        }
      };
    } catch (stripeError: unknown) {
      let errorMessage = '';
      if (stripeError instanceof Error) {
        errorMessage = stripeError.message;
      } else {
        errorMessage = String(stripeError);
      }
      logger.error(`Error retrieving subscription from Stripe:`, errorMessage);
      return {
        success: false,
        message: `Stripe API error: ${errorMessage}`,
        error: errorMessage
      };
    }
  } catch (error: unknown) {
    logger.error('Unexpected error during subscription sync:', error);
    let errorMessage = '';
    if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      errorMessage = String(error);
    }
    return { 
      success: false, 
      message: `Unexpected error: ${errorMessage}`,
      error: errorMessage
    };
  }
}

/**
 * Syncs all subscriptions in the database with Stripe
 * @returns Object with success status and results for each user
 */
/**
 * Syncs user subscriptions in batches to avoid overloading Stripe API
 * @param options Optional parameters for controlling the sync
 * @returns Object with success status and results for each user
 */
export async function syncAllSubscriptions() {
  const results = {
    success: true,
    totalProcessed: 0,
    succeeded: 0,
    failed: 0,
    details: [] as unknown[]
  };
  
  try {
    // Get all subscriptions with a Stripe subscription ID
    const { data: subscriptions, error: fetchError } = await getSupabaseAdmin()
      .from('subscriptions')
      .select('user_id, stripe_subscription_id')
      .not('stripe_subscription_id', 'is', null);
    
    if (fetchError) {
      logger.error('Error fetching subscriptions:', fetchError);
      return { success: false, message: `Database error: ${fetchError.message}` };
    }
    
    if (!subscriptions || subscriptions.length === 0) {
      return { success: true, message: 'No subscriptions found to sync' };
    }
    
    results.totalProcessed = subscriptions.length;
    
    // Process each subscription
    for (const subscription of subscriptions) {
      const result = await syncUserSubscription(subscription.user_id);
      
      if (result.success) {
        results.succeeded++;
      } else {
        results.failed++;
      }      
      results.details.push({
        userId: subscription.user_id,
        stripeSubscriptionId: subscription.stripe_subscription_id,
        success: result.success,
        message: result.message,
        data: result.data
      });
    }
    
    return results;
    
  } catch (error: unknown) {
    logger.error('Unexpected error during bulk subscription sync:', error);
    return { 
      message: `Unexpected error during bulk sync: ${error instanceof Error ? error.message : String(error)}`,
      stats: { 
        total: 0, 
        succeeded: 0, 
        failed: 0 
      } 
    };
  }
}
