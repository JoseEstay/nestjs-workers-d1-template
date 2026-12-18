import type { RoomDurableObject } from './realtime/room.durable-object.js';

/**
 * Bindings y variables del Worker (wrangler.jsonc + secretos).
 * Si agregas un binding en wrangler.jsonc, agrégalo también aquí.
 */
export interface Env {
  // Bindings
  DB: D1Database;
  FILES: R2Bucket;
  ROOMS: DurableObjectNamespace<RoomDurableObject>;

  // Variables (vars en wrangler.jsonc)
  FRONTEND_URL: string;
  BETTER_AUTH_URL: string;

  // Secretos (.dev.vars en local, `wrangler secret put` en producción)
  BETTER_AUTH_SECRET: string;
  RESEND_API_KEY?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
}
