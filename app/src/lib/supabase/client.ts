"use client";

import { createBrowserClient } from '@supabase/ssr';

/**
 * Client-side Supabase client using the recommended @supabase/ssr pattern
 * This client is used in client components and automatically manages cookies
 * 
 * @returns A Supabase client configured for browser usage
 */
export function createClient() {
  // Add logging to debug authentication issues
  console.log('[createClient] Creating browser Supabase client');
  
  const client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'
  );
  
  // Return the initialized client
  return client;
}

// For backward compatibility with existing code
export const createClientSupabaseClient = createClient;
