import pino from 'pino';
import type { Logger } from '@acp-mobile/shared';

const pinoLogger = pino({
  name: 'acp-server',
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
});

export function createPinoLogger(): Logger {
  return {
    info: (message, ...args) => pinoLogger.info(args.length ? { args } : {}, message),
    error: (message, error) => {
      if (error instanceof Error) {
        pinoLogger.error({ err: error }, message);
      } else if (error !== undefined) {
        pinoLogger.error({ err: String(error) }, message);
      } else {
        pinoLogger.error(message);
      }
    },
    warn: (message, ...args) => pinoLogger.warn(args.length ? { args } : {}, message),
    debug: (message, ...args) => pinoLogger.debug(args.length ? { args } : {}, message),
  };
}
