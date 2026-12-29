/**
 * Type declarations for Supabase related modules.
 * The implementation lives in src/lib/supabase/server.ts; these aliases keep
 * older imports type-checking against the same client factory.
 */

declare module '@/lib/supabase/server' {
  import { SupabaseClient } from '@supabase/supabase-js';

  export function createClient(): SupabaseClient;
  export function createServerClient(): SupabaseClient;
  export function createServerSupabaseClient(): SupabaseClient;
}
