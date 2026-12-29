
import { logger } from '@/lib/logger';
import env from './env-config';

/**
 * Verifies a reCAPTCHA token server-side
 * @param token The reCAPTCHA token from the client
 * @returns Promise<boolean> True if verification successful
 */
export async function verifyRecaptcha(token: string): Promise<boolean> {
  try {
    // Return true in development mode if reCAPTCHA is not configured
    if (env.app.environment !== 'production' && !env.recaptcha.secretKey) {
      logger.warn('ReCAPTCHA verification skipped in development mode');
      return true;
    }

    // In production, we require the secret key
    if (!env.recaptcha.secretKey) {
      logger.error('ReCAPTCHA secret key is missing');
      return false;
    }

    // Build the verification request to Google's reCAPTCHA API
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: env.recaptcha.secretKey,
        response: token,
      }),
    });

    const result = await response.json();

    if (!result.success) {
      logger.error('ReCAPTCHA verification failed:', result['error-codes']);
      return false;
    }

    // Add additional security checks if needed
    // - Check the hostname matches your domain
    // - Validate the score for v3 reCAPTCHA (not applicable for v2)
    // - Check if the action matches expected value (for v3)

    return true;
  } catch (error) {
    logger.error('Error verifying reCAPTCHA token:', error);
    return false;
  }
}
