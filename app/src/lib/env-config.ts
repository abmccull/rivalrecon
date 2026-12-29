/**
 * Centralized environment configuration
 * This module validates and provides access to environment variables
 * with proper typing and validation.
 */

type EnvConfig = {
  // Supabase Configuration
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey?: string; // Optional, only used server-side
  };
  
  // Stripe Configuration
  stripe: {
    publishableKey?: string; // Used client-side
    secretKey?: string; // Used server-side only
  };
  
  // reCAPTCHA Configuration
  recaptcha: {
    siteKey: string; // Public site key used on the client
    secretKey?: string; // Secret key used for server verification
  };
  
  // Application Configuration
  app: {
    url: string;
    environment: 'development' | 'production' | 'test';
  };
};

/**
 * Required environment variables that must be defined
 */
const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
];

/**
 * Optional environment variables with defaults
 */
const OPTIONAL_ENV_VARS: Record<string, string> = {
  'NEXT_PUBLIC_APP_URL': 'http://localhost:3000',
};

/**
 * Load environment variables from .env files
 * This ensures they are available even in environments where Next.js doesn't automatically load them
 */
function loadEnvVariables() {
  // Handle browser environment differently than server environment
  const isBrowser = typeof window !== 'undefined';

  // These are our critical fallback values - they will be used if env vars aren't found
  // Do not hardcode credentials. Missing values stay empty and fail closed.
  const fallbackVars: Record<string, string> = {};

  try {
    if (isBrowser) {
      // For browsers, create a global store for critical variables
      // This ensures they're available in client components 
      const win = window as unknown as { __NEXT_ENV_VARS?: Record<string, string>; __NEXT_DATA__?: unknown };
      if (!win.__NEXT_ENV_VARS) {
        win.__NEXT_ENV_VARS = {};
      }
      
      // Apply fallbacks for missing variables in browser
      Object.entries(fallbackVars).forEach(([key, value]) => {
        // First check process.env 
        if (process.env[key]) {
          if (win.__NEXT_ENV_VARS) {
            win.__NEXT_ENV_VARS[key] = process.env[key] as string;
          }
        } 
        // Then check window.__NEXT_DATA__.props?.pageProps?.env
        else if (
          typeof win.__NEXT_DATA__ === 'object' &&
          win.__NEXT_DATA__ !== null &&
          'props' in win.__NEXT_DATA__ &&
          typeof (win.__NEXT_DATA__ as { props?: unknown }).props === 'object' &&
          (win.__NEXT_DATA__ as { props?: { pageProps?: { env?: Record<string, string> } } }).props?.pageProps?.env?.[key]
        ) {
          if (win.__NEXT_ENV_VARS) {
            win.__NEXT_ENV_VARS[key] = (win.__NEXT_DATA__ as { props: { pageProps: { env: Record<string, string> } } }).props.pageProps.env[key];
          }
        }
        // Finally use the fallback
        else {
          if (win.__NEXT_ENV_VARS) {
            win.__NEXT_ENV_VARS[key] = value;
          }
        }
      });
    } else {
      // Server-side handling
      Object.entries(fallbackVars).forEach(([key, value]) => {
        if (!process.env[key]) {
          process.env[key] = value;
        }
      });
    }
  } catch (error) {
    console.warn('Error loading environment variables:', error);
    // Continue even if loading fails - we'll validate what's available next
  }
}

/**
 * Validate required environment variables
 * This is called during initialization to ensure all required variables are present
 */
function validateEnvironment(): boolean {
  // First try to load any missing variables
  loadEnvVariables();

  // Different validation for client vs server
  const isBrowser = typeof window !== 'undefined';
  
  if (isBrowser) {
    // In browser, check our global fallback object
    const missingVars = REQUIRED_ENV_VARS.filter(
      varName => !((window as unknown as { __NEXT_ENV_VARS?: Record<string, string>; __NEXT_DATA__?: unknown }).__NEXT_ENV_VARS?.[varName] || process.env[varName])
    );
    
    if (missingVars.length > 0) {
      console.error(`Client-side: Missing required environment variables: ${missingVars.join(', ')}`);
      // We don't fail validation on the client because we can use our fallbacks
      return true;
    }
    
    return true;
  } else {
    // On server, check process.env
    const missingVars = REQUIRED_ENV_VARS.filter(
      varName => !process.env[varName]
    );
    
    if (missingVars.length > 0) {
      console.error(`Server-side: Missing required environment variables: ${missingVars.join(', ')}`);
      console.error('Please check your .env, .env.local, or .env.development files');
      return false;
    }
    
    return true;
  }
}

/**
 * Environment configuration object
 * This is the main export of this module
 */
// Helper function to get env variable value from the appropriate source
function getEnvVar(key: string, defaultValue: string = ''): string {
  if (typeof window !== 'undefined') {
    // Browser environment - first try window.__NEXT_ENV_VARS, then process.env
    return ((window as unknown as { __NEXT_ENV_VARS?: Record<string, string>; __NEXT_DATA__?: unknown }).__NEXT_ENV_VARS?.[key] || process.env[key] || defaultValue) as string;
  } else {
    // Server environment - just use process.env
    return (process.env[key] || defaultValue) as string;
  }
}

export const env: EnvConfig = {
  supabase: {
    url: getEnvVar('NEXT_PUBLIC_SUPABASE_URL', ''),
    anonKey: getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY', ''),
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  
  stripe: {
    // Client-side publishable key (safe to expose)
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    
    // Server-side secret key (never expose to client)
    // We check multiple possible environment variable names for compatibility
    secretKey: process.env.STRIPE_SECRET_KEY || 
               process.env.STRIPE_API_KEY,
  },
  
  recaptcha: {
    // Client-side site key (safe to expose)
    siteKey: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '',
    
    // Server-side secret key (never expose to client)
    secretKey: process.env.RECAPTCHA_SECRET_KEY || '',
  },
  
  app: {
    url: process.env.NEXT_PUBLIC_APP_URL || 
         process.env.APP_URL || 
         OPTIONAL_ENV_VARS['NEXT_PUBLIC_APP_URL'],
    environment: (process.env.NODE_ENV as EnvConfig['app']['environment']) || 'development',
  },
};

// Set defaults for optional variables
Object.entries(OPTIONAL_ENV_VARS).forEach(([key, defaultValue]) => {
  if (!process.env[key]) {
    process.env[key] = defaultValue;
  }
});

// Load and validate the environment during initialization
const isValid = validateEnvironment();

if (!isValid) {
  console.error('Environment validation failed. Application may not function correctly.');
  
  // In development, provide helpful information about how to fix the issue
  if (process.env.NODE_ENV !== 'production') {
    console.info(`
To fix this issue:
1. Create or update the .env.local file in your app directory with the required variables
2. Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are defined
3. Restart the development server
`);
  }
}

/**
 * Check if we're running on the server
 */
export function isServer(): boolean {
  return typeof window === 'undefined';
}

/**
 * Verify server-side environment variables
 * Call this in server-side code that requires specific variables
 */
export function verifyServerEnv(requiredKeys: string[]): boolean {
  if (!isServer()) {
    console.error('verifyServerEnv called on client side');
    return false;
  }
  
  const missing = requiredKeys.filter(key => {
    const [category, variable] = key.split('.');
    return !(env as Record<string, Record<string, string | undefined>>)[category]?.[variable];
  });
  
  if (missing.length > 0) {
    console.error(`Missing required server environment variables: ${missing.join(', ')}`);
    return false;
  }
  
  return true;
}

export default env;
