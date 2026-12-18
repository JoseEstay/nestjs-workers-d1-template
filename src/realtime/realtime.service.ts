import { Injectable } from '@nestjs/common';
import { env } from 'cloudflare:workers';

import type { Env } from '../env.js';
import type { RoomEvent } from './room.durable-object.js';

/** Publica eventos en una sala. Llamar SIEMPRE después de guardar en D1. */
@Injectable()
export class RealtimeService {
  publish(room: string, event: RoomEvent): Promise<number> {
    // Se lee el binding en cada llamada (no se guarda en el constructor):
    // así siempre usa el entorno vigente del Worker.
    const { ROOMS } = env as unknown as Env;
    return ROOMS.get(ROOMS.idFromName(room)).broadcast(event);
  }
}
