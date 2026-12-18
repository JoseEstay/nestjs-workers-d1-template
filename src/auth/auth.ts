import { betterAuth } from 'better-auth';

import type { Env } from '../env.js';

export const USER_ROLES = ['USER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * better-auth usa D1 directamente (detecta el binding y usa su dialecto para D1).
 * Las tablas están en migrations/0001_auth.sql.
 */
export function createAuth(env: Env) {
  return betterAuth({
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    trustedOrigins: [env.FRONTEND_URL],
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        // input: false -> nadie puede asignarse un rol al registrarse
        role: { type: 'string', defaultValue: 'USER', input: false },
      },
    },
    // Para compartir la sesión entre app.tudominio.cl y api.tudominio.cl:
    // advanced: { crossSubDomainCookies: { enabled: true, domain: 'tudominio.cl' } },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type SessionUser = Auth['$Infer']['Session']['user'];

const instances = new WeakMap<Env, Auth>();

/** Una instancia por entorno, reutilizada entre peticiones. */
export function getAuth(env: Env): Auth {
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}
