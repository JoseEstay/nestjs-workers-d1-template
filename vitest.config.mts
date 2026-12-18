import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Los tests corren dentro del runtime de Workers (workerd) con D1, R2 y Durable Objects locales.
// El Worker se prueba compilado (dist/), así que ejecuta `pnpm build` antes de `pnpm test`.
export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        // Las migraciones se pasan como binding y se aplican en test/setup.ts
        bindings: { TEST_MIGRATIONS: await readD1Migrations('./migrations') },
      },
    })),
  ],
  test: {
    setupFiles: ['./test/setup.ts'],
    // El primer request levanta NestJS y better-auth hashea la contraseña: puede tardar.
    testTimeout: 30_000,
  },
});
