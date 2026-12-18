import { applyD1Migrations, env } from 'cloudflare:test';

// Aplica migrations/*.sql a la D1 local de los tests (solo las que falten).
const testEnv = env as unknown as { DB: D1Database; TEST_MIGRATIONS: D1Migration[] };
await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);
