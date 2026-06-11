const levels = {
  info: '✅ INFO ',
  warn: '⚠️  WARN ',
  error: '❌ ERROR',
  debug: '🔍 DEBUG',
};

const timestamp = () => new Date().toISOString();

const logger = {
  info: (message, ...args) => {
    console.log(`[${timestamp()}] ${levels.info}  ${message}`, ...args);
  },

  warn: (message, ...args) => {
    console.warn(`[${timestamp()}] ${levels.warn}  ${message}`, ...args);
  },

  error: (message, ...args) => {
    console.error(`[${timestamp()}] ${levels.error} ${message}`, ...args);
  },

  debug: (message, ...args) => {
    if (process.env.NODE_ENV === 'development') {
      console.debug(`[${timestamp()}] ${levels.debug} ${message}`, ...args);
    }
  },
};

export default logger;