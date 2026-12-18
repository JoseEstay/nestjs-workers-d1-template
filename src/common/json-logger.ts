import type { LoggerService } from '@nestjs/common';

import { redact } from './redact.js';

type Level = 'log' | 'error' | 'warn' | 'debug' | 'verbose';

/**
 * Logger de NestJS que escribe JSON en la consola.
 * Cloudflare lo guarda en Workers Logs (observability.enabled en wrangler.jsonc),
 * donde se puede filtrar por context, level, etc.
 */
export class JsonLogger implements LoggerService {
  private write(level: Level, message: unknown, params: unknown[]) {
    const context = typeof params.at(-1) === 'string' ? params.pop() : undefined;
    const entry = {
      level,
      context,
      message: typeof message === 'string' ? message : redact(message),
      ...(params.length ? { details: redact(params) } : {}),
      time: new Date().toISOString(),
    };
    const line = JSON.stringify(entry);
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
  }

  log(message: unknown, ...params: unknown[]) { this.write('log', message, params); }
  error(message: unknown, ...params: unknown[]) { this.write('error', message, params); }
  warn(message: unknown, ...params: unknown[]) { this.write('warn', message, params); }
  debug(message: unknown, ...params: unknown[]) { this.write('debug', message, params); }
  verbose(message: unknown, ...params: unknown[]) { this.write('verbose', message, params); }
}
