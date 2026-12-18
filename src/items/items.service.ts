import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { CreateItemDto } from './dto/create-item.dto.js';
import type { UpdateItemDto } from './dto/update-item.dto.js';

/**
 * CRUD de ejemplo: muestra el patrón "guardar en D1 y después avisar por WebSocket".
 * Reemplázalo por los módulos de tu dominio.
 */
@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
  ) {}

  findAll(ownerId: string) {
    return this.prisma.item.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(ownerId: string, dto: CreateItemDto) {
    const item = await this.prisma.item.create({ data: { ...dto, ownerId } });
    await this.realtime.publish(`user:${ownerId}`, { type: 'item:created', data: item });
    return item;
  }

  async update(ownerId: string, id: string, dto: UpdateItemDto) {
    const { count } = await this.prisma.item.updateMany({
      where: { id, ownerId },
      data: dto,
    });
    if (count === 0) throw new NotFoundException();
    const item = await this.prisma.item.findUniqueOrThrow({ where: { id } });
    await this.realtime.publish(`user:${ownerId}`, { type: 'item:updated', data: item });
    return item;
  }

  async remove(ownerId: string, id: string) {
    const { count } = await this.prisma.item.deleteMany({ where: { id, ownerId } });
    if (count === 0) throw new NotFoundException();
    await this.realtime.publish(`user:${ownerId}`, { type: 'item:deleted', data: { id } });
  }
}
