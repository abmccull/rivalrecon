import { createServerClient as createSupabaseServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'

/**
 * Server-side Supabase client for App Router components, actions, and routes.
 * Cookie access is skipped during static generation, when headers() is unavailable.
 */
function createSupabaseClient() {
  // Placeholders let `next build` construct a client when env is unset.
  // They are not credentials and must be replaced by real project values at runtime.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  return createSupabaseServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        async get(name) {
          try {
            try {
              await headers()
            } catch {
              return undefined
            }

            const cookieStore = await cookies()
            return cookieStore.get(name)?.value
          } catch (error) {
            console.error(`Error getting cookie '${name}':`, error)
            return undefined
          }
        },
        async set(name, value, options) {
          try {
            const cookieStore = await cookies()
            cookieStore.set({
              name,
              value,
              ...options,
            })
          } catch (error) {
            console.error(`Error setting cookie '${name}':`, error)
          }
        },
        async remove(name, options) {
          try {
            const cookieStore = await cookies()
            cookieStore.set({
              name,
              value: '',
              maxAge: 0,
              ...options,
            })
          } catch (error) {
            console.error(`Error removing cookie '${name}':`, error)
          }
        },
      },
    }
  )
}

export const createClient = createSupabaseClient
export const createServerClient = createSupabaseClient
export const createServerSupabaseClient = createSupabaseClient
