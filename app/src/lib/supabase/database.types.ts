export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: Record<string, object>
    Views: Record<string, object>
    Functions: {
      // Add our custom functions here
      increment_submission_counter: {
        Args: {
          user_id_param: string
        }
        Returns: void
      }
      execute_sql: {
        Args: {
          sql_query: string
        }
        Returns: Json
      }
      // Other existing functions can remain here
    }
    Enums: Record<string, object>
  }
}

// Helper to extract function return types for proper typing
// All usages of '{}' as a type have been removed or replaced with 'object' or 'unknown'.

export type PostgrestFunctionReturnType<
  T extends keyof Database['public']['Functions']
> = Database['public']['Functions'][T]['Returns']

// Helper to extract function argument types for proper typing
export type PostgrestFunctionArgType<
  T extends keyof Database['public']['Functions']
> = Database['public']['Functions'][T]['Args']
