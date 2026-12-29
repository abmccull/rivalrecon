"use server";

import { createServerClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

/**
 * Maintains the custom usage tracking system in Supabase
 * This handles creating and updating the usage_tracking table
 */
export async function getOrCreateUsageTracking(userId: string) {
  const supabase = await createServerClient();
  
  // Try to get existing usage tracking record
  const { data, error } = await supabase
    .from('usage_tracking')
    .select('*')
    .eq('user_id', userId)
    .single();
    
  if (error) {
    // If no record exists, create a new one
    if (error.code === 'PGRST116') { // No rows returned
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      
      const { data: newRecord, error: insertError } = await supabase
        .from('usage_tracking')
        .insert({
          user_id: userId,
          monthly_count: 1,
          renewal_date: nextMonth.toISOString(),
          monthly_limit: 10 // Default limit
        })
        .select()
        .single();
        
      if (insertError) {
        logger.error('Error creating usage tracking:', insertError);
        return null;
      }
      
      return newRecord;
    }
    
    logger.error('Error fetching usage tracking:', error);
    return null;
  }
  
  return data;
}

/**
 * Increments the monthly usage counter
 * Resets counter if renewal date has passed
 */
export async function incrementUsageCounter(userId: string) {
  const supabase = await createServerClient();
  
  // Get current record
  const tracking = await getOrCreateUsageTracking(userId);
  if (!tracking) return false;
  
  // Check if we need to reset (renewal date passed)
  const now = new Date();
  const renewalDate = new Date(tracking.renewal_date);
  
  if (now >= renewalDate) {
    // Reset counter and update renewal date
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    
    const { error } = await supabase
      .from('usage_tracking')
      .update({
        monthly_count: 1, // Reset to 1 for current submission
        renewal_date: nextMonth.toISOString()
      })
      .eq('id', tracking.id);
      
    if (error) {
      logger.error('Error resetting usage counter:', error);
      return false;
    }
  } else {
    // Increment counter
    const { error } = await supabase
      .from('usage_tracking')
      .update({
        monthly_count: (tracking.monthly_count || 0) + 1
      })
      .eq('id', tracking.id);
      
    if (error) {
      logger.error('Error incrementing usage counter:', error);
      return false;
    }
  }
  
  return true;
}

/**
 * Gets the current usage data for display
 */
export async function getMonthlyUsage(userId: string) {
  const tracking = await getOrCreateUsageTracking(userId);
  
  if (!tracking) {
    // Return default values if no tracking record
    return {
      used: 0,
      limit: 10,
      renewalDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString().split('T')[0]
    };
  }
  
  return {
    used: tracking.monthly_count || 0,
    limit: tracking.monthly_limit || 10,
    renewalDate: new Date(tracking.renewal_date).toISOString().split('T')[0]
  };
}
