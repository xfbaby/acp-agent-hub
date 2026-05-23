export interface Logger {
  info(message: string, ...args: unknown[]): void;
  error(message: string, error?: unknown): void;
  warn(message: string, ...args: unknown[]): void;
  debug(message: string, ...args: unknown[]): void;
}

function formatMessage(level: string, message: string, args: unknown[]): string {
  const timestamp = new Date().toISOString();
  const extra = args.length > 0 ? ' ' + args.map(a => JSON.stringify(a)).join(' ') : '';
  return `[${timestamp}] ${level}: ${message}${extra}`;
}

let _logger: Logger = {
  info(message, ...args) {
    console.log(formatMessage('INFO', message, args));
  },
  error(message, error) {
    console.error(formatMessage('ERROR', message, []));
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    } else if (error !== undefined) {
      console.error(String(error));
    }
  },
  warn(message, ...args) {
    console.warn(formatMessage('WARN', message, args));
  },
  debug(message, ...args) {
    console.debug(formatMessage('DEBUG', message, args));
  },
};

export function setLogger(logger: Logger): void {
  _logger = logger;
}

export function getLogger(): Logger {
  return _logger;
}

// Convenience shorthands used throughout the shared package.
export const log = (message: string, ...args: unknown[]): void => _logger.info(message, ...args);
export const logError = (message: string, error?: unknown): void => _logger.error(message, error);
export const logWarn = (message: string, ...args: unknown[]): void => _logger.warn(message, ...args);
