import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOUDFLARE_ENV } from 'nestjs-cloudflare';

import type { Env } from '../env.js';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
}

/**
 * Correos con Resend (fetch). Úsalo con ctx.waitUntil o sin await en la petición:
 * si falla, se registra y la acción principal no se revierte.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(@Inject(CLOUDFLARE_ENV) private readonly env: Env) {}

  async send(message: MailMessage, from = 'App <no-reply@tudominio.cl>'): Promise<void> {
    if (!this.env.RESEND_API_KEY) {
      this.logger.warn(`RESEND_API_KEY no configurada; correo a ${message.to} omitido`);
      return;
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, ...message }),
    });
    if (!response.ok) {
      this.logger.error(`Resend respondió ${response.status}`);
    }
  }
}
