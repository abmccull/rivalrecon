'use client';

import { use } from 'react';

/**
 * Unwrap a promise in a Client Component
 * This React Hook utility allows you to access data from dynamic APIs in Client Components
 * 
 * Example usage:
 * ```
 * // In a Client Component
 * function ProfileClient({ params }) {
 *   const { id } = useUnwrap(params);
 *   return <div>User ID: {id}</div>
 * }
 * ```
 * 
 * @param promise - The promise to unwrap
 * @returns The unwrapped value of the promise
 */
export function useUnwrap<T>(promise: Promise<T>): T {
  return use(promise);
}
