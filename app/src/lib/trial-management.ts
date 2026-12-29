/**
 * Functions for managing trial eligibility and preventing trial abuse
 */
import { createServerClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

/**
 * Checks if a user is eligible for a free trial
 * @param userId The user's ID
 * @returns An object indicating trial eligibility and reason if ineligible
 */
export async function checkTrialEligibility(userId: string) {
  // Get Supabase client
  const supabase = await createServerClient();
  
  // Check if user has had a trial before
  const { data: trialHistory, error } = await supabase
    .from('trial_history')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
    logger.error('Error checking trial history:', error);
    return { 
      eligible: false, 
      reason: 'An error occurred while checking eligibility' 
    };
  }
  
  // If user has trial history, they're not eligible
  if (trialHistory) {
    return { 
      eligible: false, 
      reason: 'You have already used your free trial',
      trialStart: trialHistory.trial_started_at,
      trialEnd: trialHistory.trial_ended_at
    };
  }
  
  // Check if user's email domain is from a disposable email provider
  // This helps prevent users from creating multiple accounts
  const { data } = await supabase.auth.getUser();
  if (data?.user?.email) {
    const emailDomain = data.user.email.split('@')[1];
    if (isDisposableEmailDomain(emailDomain)) {
      return { 
        eligible: false, 
        reason: 'Free trials are not available for temporary email addresses' 
      };
    }
  }
  
  return { eligible: true };
}

/**
 * Records a new trial in the trial history for a user
 * @param userId The user's ID
 * @param trialEndDate When the trial will end
 */
export async function recordNewTrial(userId: string, trialEndDate: Date) {
  // Get Supabase client
  const supabase = await createServerClient();
  
  const { error } = await supabase
    .from('trial_history')
    .insert({
      user_id: userId,
      trial_started_at: new Date(),
      trial_ended_at: trialEndDate,
      trial_status: 'active'
    });
  
  if (error) {
    logger.error('Error recording trial history:', error);
    throw new Error('Failed to record trial information');
  }
  
  return { success: true };
}

/**
 * Updates a trial record when it ends or is canceled
 * @param userId The user's ID
 * @param status The final status (completed, canceled, upgraded)
 */
export async function updateTrialStatus(userId: string, status: 'completed' | 'canceled' | 'upgraded') {
  // Get Supabase client
  const supabase = await createServerClient();
  
  const { error } = await supabase
    .from('trial_history')
    .update({
      trial_status: status,
      updated_at: new Date()
    })
    .eq('user_id', userId);
  
  if (error) {
    logger.error('Error updating trial status:', error);
    throw new Error('Failed to update trial status');
  }
  
  return { success: true };
}

/**
 * Basic check for common disposable email domains
 * In production, you might want to use a more comprehensive list or a service
 */
function isDisposableEmailDomain(domain: string): boolean {
  const disposableDomains = [
    'tempmail.com', 'guerrillamail.com', 'mailinator.com', 
    'yopmail.com', 'trashmail.com', 'temp-mail.org',
    'fakeinbox.com', '10minutemail.com', 'sharklasers.com'
    // Add more as needed
  ];
  
  return disposableDomains.includes(domain.toLowerCase());
}
