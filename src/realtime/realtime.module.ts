import { Global, Module } from '@nestjs/common';

import { RealtimeService } from './realtime.service.js';
import { RoomGateway } from './room.gateway.js';

@Global()
@Module({
  providers: [RoomGateway, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
