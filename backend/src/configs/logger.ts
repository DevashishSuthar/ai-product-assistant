import pino from 'pino';
import { NODE_ENV } from './env';

const isDevelopment = NODE_ENV === 'development';

const logger = pino({
  level: process.env.PINO_LOG_LEVEL || (isDevelopment ? 'debug' : 'info'),
  transport: isDevelopment
    ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:HH:MM:ss',
        ignore: 'pid,hostname',
        singleLine: false,
      },
    }
    : undefined,
  timestamp: isDevelopment ? undefined : pino.stdTimeFunctions.isoTime,
});

export default logger;
