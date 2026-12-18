import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';

import { LIVE_PATH } from './realtime.constants.js';

/**
 * Gateway de NestJS alojado en un Durable Object (una instancia por sala).
 * Los mensajes del cliente llegan como {"event":"ping","data":...}.
 */
@WebSocketGateway({ path: LIVE_PATH })
export class RoomGateway {
  @SubscribeMessage('ping')
  ping(@MessageBody() data: unknown) {
    return { event: 'pong', data };
  }
}
