"use client";

import { createClient } from '@/lib/supabase/client';
import type { SupabaseClient } from '@/lib/supabase/custom-types';
import { withCounter } from '@/lib/supabase/custom-types';

/**
 * Debug utility to test the increment_submission_counter function directly
 * Call this from the browser console to test the counter increment
 */
export async function testIncrementCounter() {
  try {
    const supabase = createClient();
    
    // Get current user
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error("Not authenticated");
      return { success: false, error: "Not authenticated" };
    }
    
    console.log('Testing increment_submission_counter for user:', session.user.id);
    
    // First, get current subscription state
    const { data: beforeSub, error: beforeError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', session.user.id)
      .single();
      
    if (beforeError) {
      console.error('Error fetching subscription before update:', beforeError);
      return { success: false, error: beforeError };
    }
    
    // Use our helper to properly type the subscription with counter
    const typedBeforeSub = withCounter(beforeSub);
    const beforeCount = typedBeforeSub.submission_counter || 0;
    console.log('Current submission_counter:', beforeCount);
    
    // Call the RPC function
    // Cast to our custom type that includes our functions
    const customClient = supabase as unknown as SupabaseClient;
    const { error: rpcError } = await customClient.rpc(
      'increment_submission_counter', // Function name as it exists in Supabase
      { user_id_param: session.user.id }
    );
    
    if (rpcError) {
      console.error('RPC error:', rpcError);
      return { success: false, error: rpcError };
    }
    
    // Check if counter was updated
    const { data: afterSub, error: afterError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', session.user.id)
      .single();
      
    if (afterError) {
      console.error('Error fetching subscription after update:', afterError);
      return { success: false, error: afterError };
    }
    
    // Use our helper to properly type the subscription with counter
    const typedAfterSub = withCounter(afterSub);
    const afterCount = typedAfterSub.submission_counter || 0;
    console.log('Updated submission_counter:', afterCount);
    
    return {
      success: true,
      beforeCount,
      afterCount,
      increased: afterCount > beforeCount,
      difference: afterCount - beforeCount
    };
  } catch (err) {
    console.error('Test failed with exception:', err);
    return { success: false, error: err };
  }
}

/**
 * Debug utility to directly update subscription counter without RPC
 */
export async function directUpdateCounter() {
  try {
    const supabase = createClient();
    
    // Get current user
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error("Not authenticated");
      return { success: false, error: "Not authenticated" };
    }
    
    // Get current subscription
    const { data: sub, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', session.user.id)
      .single();
      
    if (subError) {
      console.error('Error fetching subscription:', subError);
      return { success: false, error: subError };
    }
    
    // Use our helper to properly type the subscription with counter
    const typedSub = withCounter(sub);
    const currentCount = typedSub.submission_counter || 0;
    console.log('Current count:', currentCount);
    
    // Direct update without RPC
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        submission_counter: currentCount + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', sub.id);
      
    if (updateError) {
      console.error('Update error:', updateError);
      return { success: false, error: updateError };
    }
    
    return { 
      success: true, 
      message: 'Directly updated counter from ' + currentCount + ' to ' + (currentCount + 1) 
    };
  } catch (err) {
    console.error('Direct update failed:', err);
    return { success: false, error: err };
  }
}

// Expose these functions on the window object for console access
if (typeof window !== 'undefined') {
  // @ts-expect-error: Expose for browser console usage in dev
  window.testIncrementCounter = testIncrementCounter;
  // @ts-expect-error: Expose for browser console usage in dev
  window.directUpdateCounter = directUpdateCounter;
}
