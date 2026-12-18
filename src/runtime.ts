import 'reflect-metadata';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { env } from 'cloudflare:workers';
import { createWorker } from 'nestjs-cloudflare';
import { CloudflareWebSocketAdapter } from 'nestjs-cloudflare/websockets';

import { AppModule } from './app.module.js';
import { JsonLogger } from './common/json-logger.js';
import type { Env } from './env.js';

export const adapter = new CloudflareWebSocketAdapter();

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: new JsonLogger() });
  const { FRONTEND_URL } = env as unknown as Env;

  app.enableCors({ origin: [FRONTEND_URL], credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useWebSocketAdapter(adapter);
  return app;
}

/** La app de NestJS se crea en la primera petición y se reutiliza en el isolate. */
export const worker = createWorker<Env>(bootstrap);
