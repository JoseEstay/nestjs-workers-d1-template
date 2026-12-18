import { CloudflareWebSocketDurableObject } from 'nestjs-cloudflare/websockets';

import type { Env } from '../env.js';
import { adapter, worker } from '../runtime.js';
import { LIVE_PATH } from './realtime.constants.js';

export interface RoomEvent {
  type: string;
  data: unknown;
  version?: number;
}

/**
 * Una sala por id (ej. un torneo). Acepta WebSockets con hibernación
 * y expone broadcast() por RPC para que la API avise a los conectados.
 */
export class RoomDurableObject extends CloudflareWebSocketDurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, {
      adapter,
      path: LIVE_PATH,
      getApplication: worker.getApplication,
    });
  }

  /** Envía un evento a todas las conexiones de la sala. */
  async broadcast(event: RoomEvent): Promise<number> {
    const message = JSON.stringify(event);
    const sockets = this.ctx.getWebSockets();
    for (const socket of sockets) {
      try {
        socket.send(message);
      } catch {
        // conexión cerrada: se ignora
      }
    }
    return sockets.length;
  }
}
