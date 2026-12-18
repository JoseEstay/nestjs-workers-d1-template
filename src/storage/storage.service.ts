import { Inject, Injectable } from '@nestjs/common';
import { AwsClient } from 'aws4fetch';
import { CLOUDFLARE_ENV } from 'nestjs-cloudflare';

import type { Env } from '../env.js';

/**
 * Archivos en R2.
 * - Lectura/escritura desde el Worker: binding FILES (sin credenciales).
 * - URLs firmadas (subida directa del navegador o lectura temporal): API S3 de R2,
 *   requiere los secretos R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY y R2_BUCKET_NAME.
 */
@Injectable()
export class StorageService {
  constructor(@Inject(CLOUDFLARE_ENV) private readonly env: Env) {}

  put(key: string, body: ReadableStream | ArrayBuffer | string, contentType?: string) {
    return this.env.FILES.put(key, body, {
      httpMetadata: contentType ? { contentType } : undefined,
    });
  }

  get(key: string) {
    return this.env.FILES.get(key);
  }

  delete(key: string) {
    return this.env.FILES.delete(key);
  }

  /** URL firmada temporal. method PUT para subir, GET para leer. */
  async signedUrl(key: string, method: 'GET' | 'PUT', expiresInSeconds = 120): Promise<string> {
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = this.env;
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
      throw new Error('Faltan los secretos de R2 para firmar URLs');
    }
    const client = new AwsClient({
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
      service: 's3',
      region: 'auto',
    });
    const url = new URL(
      `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET_NAME}/${key}`,
    );
    url.searchParams.set('X-Amz-Expires', String(expiresInSeconds));
    const signed = await client.sign(new Request(url, { method }), {
      aws: { signQuery: true },
    });
    return signed.url;
  }
}
