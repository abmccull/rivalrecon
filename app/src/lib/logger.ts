/**
 * Logger utility for RivalRecon
 * Centralizes logging and allows for environment-based control
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

// Read environment from Next.js environment variable
const isProduction = process.env.NODE_ENV === 'production';

// Default log level based on environment
const defaultLevel: LogLevel = isProduction ? 'error' : 'debug';

// Configurable log level (can be overridden at runtime)
let currentLogLevel: LogLevel = defaultLevel;

// Log level hierarchy (higher index = higher severity)
const logLevels: Record<LogLevel, number> = {
  'debug': 0,
  'info': 1,
  'warn': 2,
  'error': 3
};

/**
 * Sets the current log level
 * @param level The log level to set
 */
const setLogLevel = (level: LogLevel): void => {
  currentLogLevel = level;
};

/**
 * Determines if a message at the given level should be logged
 * @param level The log level to check
 * @returns Whether messages at this level should be logged
 */
const shouldLog = (level: LogLevel): boolean => {
  return logLevels[level] >= logLevels[currentLogLevel];
};

// Format log timestamp
const timestamp = (): string => {
  return new Date().toISOString();
};

// The logger object with methods for each log level
export const logger = {
  /**
   * Logs a debug message (only in non-production)
   */
  debug: (message: string, ...args: unknown[]): void => {
    if (shouldLog('debug') && !isProduction) {
      // Never log debug in production
      console.debug(`[${timestamp()}] [DEBUG] ${message}`, ...args);
    }
  },

  /**
   * Logs an informational message
   * @deprecated Use info() instead for better semantic clarity
   */
  log: (message: string, ...args: unknown[]): void => {
    if (shouldLog('info')) {
      console.log(`[${timestamp()}] [INFO] ${message}`, ...args);
    }
  },

  /**
   * Logs an informational message
   */
  info: (message: string, ...args: unknown[]): void => {
    if (shouldLog('info')) {
      console.info(`[${timestamp()}] [INFO] ${message}`, ...args);
    }
  },

  /**
   * Logs a warning message
   */
  warn: (message: string, ...args: unknown[]): void => {
    if (shouldLog('warn')) {
      console.warn(`[${timestamp()}] [WARN] ${message}`, ...args);
    }
  },

  /**
   * Logs an error message (always logged in all environments)
   */
  error: (message: string, ...args: unknown[]): void => {
    if (shouldLog('error')) {
      console.error(`[${timestamp()}] [ERROR] ${message}`, ...args);
    }
  },

  /**
   * Set the current log level
   */
  setLevel: setLogLevel,

  /**
   * Get the current log level
   */
  getLevel: (): LogLevel => currentLogLevel
};

// Alias for compatibility with common logging patterns
export const log = logger.log;
export const info = logger.info;
export const debug = logger.debug;
export const warn = logger.warn;
export const error = logger.error;

export default logger;
