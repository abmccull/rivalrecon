import { logger } from '@/lib/logger';

// Use the API endpoints instead of direct database access to avoid type errors

// Define types for tracking usage




/**
 * Increments the usage count for a specific user and action type
 */
export async function incrementUsage(userId: string, actionType: 'submission') {
  try {
    // Use the API endpoint to increment usage
    const response = await fetch('/api/subscription/usage/increment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        actionType
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to increment usage');
    }

    return true;
  } catch (error) {
    logger.error('Error incrementing usage:', error);
    return false;
  }
}

/**
 * Checks if a user has reached their usage limit
 * Returns true if they have remaining usage, false if they've reached their limit
 */
export async function checkUsageLimit(userId: string): Promise<boolean> {
  try {
    // Use the API endpoint to check usage limits
    const response = await fetch(`/api/subscription/usage/check?userId=${encodeURIComponent(userId)}`);

    if (!response.ok) {
      throw new Error('Failed to check usage limits');
    }

    const { hasRemainingUsage } = await response.json();
    return hasRemainingUsage;
  } catch (error) {
    logger.error('Error checking usage limit:', error);
    return false; // Assume limit reached to be safe
  }
}
