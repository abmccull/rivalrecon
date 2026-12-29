import { User } from '@supabase/supabase-js';

/**
 * Syncs the Supabase user profile with backend profiles table via API.
 * This function is called after sign-in or auth state changes.
 * @param user Supabase User object
 */
export async function syncUserProfile(user: User) {
  // Basic profile data from Supabase auth user
  const profileData = {
    id: user.id,
    email: user.email ?? '', // Ensure email is not null
    // Include relevant user metadata if needed, ensure it's serializable
    // Example: full_name: user.user_metadata?.full_name ?? null
    ...((user.user_metadata ?? {}) as Record<string, unknown>), 
  };

  try {
    // Use a relative URL to ensure it works regardless of the port that Next.js is running on
    const response = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profileData),
    });

    if (!response.ok) {
      // Attempt to parse error message from backend
      const errorBody = await response.json().catch(() => ({ error: 'Failed to parse error response' }));
      // Failed to sync user profile
      // Throw an error that can be caught by the caller if needed
      throw new Error(errorBody.error || `Profile sync failed with status ${response.status}`);
    }

    // Optionally return the result from the API if useful
    const result = await response.json();
    // Profile synced successfully
    return result;

  } catch (error) {
    // Error in profile sync API call
    // Re-throw the error so the calling function knows something went wrong
    throw error;
  }
}
