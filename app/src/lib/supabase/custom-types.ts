import { createClient } from '@supabase/supabase-js';

// Basic database type from our project
type Database = ReturnType<typeof createClient>;

/**
 * This file extends the Supabase TypeScript definitions with our custom functions and fields
 */

// Define our custom database functions
export interface CustomFunctions {
  increment_submission_counter: {
    Args: { user_id_param: string };
    Returns: void;
  };
  execute_sql: {
    Args: { sql_query: string };
    Returns: unknown;
  };
}

// Define subscription table with custom fields
export interface SubscriptionWithCounter {
  id: string;
  user_id: string;
  plan_id: string;
  status: string;
  created_at: string | null;
  updated_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at: string | null;
  canceled_at: string | null;
  trial_start: string | null;
  trial_end: string | null;
  // Our custom field:
  submission_counter: number | null;
}

// Define the subscription plans table structure
export interface SubscriptionPlan {
  id: string;
  plan_id: string;
  name: string;
  description: string | null;
  monthly_limit: number | null;
  is_unlimited: boolean;
  price: number;
  monthly_price: number;
  annual_price: number;
  features: {
    dashboardAccess: boolean;
    historicalData: boolean;
    exportOptions: string[];
    priority: string;
    dedicatedSupport?: boolean;
  };
  created_at: string;
  updated_at: string;
}

// Type helper for using our custom Database type
export type SupabaseClient = Database & {
  functions: CustomFunctions;
};

// Helper function for working with the subscriptions table including our custom field
export function withCounter<T>(obj: T): T & { submission_counter?: number } {
  return obj as T & { submission_counter?: number };
}
