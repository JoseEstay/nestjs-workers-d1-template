import { Injectable } from '@nestjs/common';
import { PrismaD1 } from '@prisma/adapter-d1';
import { InjectBinding } from 'nestjs-cloudflare';

import type { Env } from '../env.js';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Prisma 7 sobre D1. Una instancia por isolate del Worker.
 * Recuerda: D1 no admite transacciones interactivas ($transaction(async tx => ...)).
 * Usa $transaction([...]) en lote o un UPDATE condicional en una sola sentencia.
 */
@Injectable()
export class PrismaService extends PrismaClient {
  // El tipo es `unknown` a propósito: con emitDecoratorMetadata, `D1Database` se emitiría
  // como referencia en tiempo de ejecución y esa clase no existe en Workers.
  constructor(@InjectBinding<Env>('DB') db: unknown) {
    super({ adapter: new PrismaD1(db as D1Database) });
  }
}
