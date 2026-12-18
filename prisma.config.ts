import { defineConfig } from 'prisma/config';

// El Worker se conecta a D1 por el binding DB (no usa esta URL).
// La CLI de Prisma solo necesita un datasource SQLite para generar el SQL de las migraciones.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: 'file:./.prisma-cli.db',
  },
});
