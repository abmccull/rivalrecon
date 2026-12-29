/**
 * Auth Helper Utilities
 * 
 * Provides utilities for authentication flows including
 * redirect URL generation for Supabase Auth.
 */

/**
 * Returns the appropriate redirect URL for authentication flows
 * Handles different environments automatically (local, preview, production)
 * 
 * @param {string} path - Optional path to append after the base URL
 * @returns {string} The complete redirect URL
 */
export const getRedirectURL = (path: string = '/auth/callback'): string => {
  // PRODUCTION: Always use the environment variable in production for consistency
  if (process.env.NODE_ENV === 'production') {
    // In production, we want a consistent URL that matches what's configured in Supabase
    const baseUrl = 'https://www.rivalrecon.io';
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${baseUrl}${cleanPath}`;
  }
  
  // DEVELOPMENT & PREVIEW: More flexible URL detection
  // Browser environment - use current hostname when available
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const baseUrl = `${protocol}//${hostname}${port}`;
    
    // Clean up the URL
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanBase}${cleanPath}`;
  }
  
  // SERVER-SIDE FALLBACK: Use environment variables when window is not available
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 
               (process.env.NEXT_PUBLIC_VERCEL_URL ? 
                 `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : 
                 'http://localhost:3000');
  
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
};

/**
 * Returns the site URL for your application
 * Useful for general redirects and app-wide URL references
 * 
 * @returns {string} The base site URL
 */
export const getSiteURL = (): string => {
  return getRedirectURL('');
};
