// tsc no copia archivos que no son .ts: el cliente de Prisma necesita su compilador de consultas (.wasm y .js).
import { cpSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const from = 'src/generated/prisma/internal';
const to = 'dist/generated/prisma/internal';
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from)) {
  if (file.endsWith('.wasm') || file.startsWith('query_compiler')) cpSync(join(from, file), join(to, file));
}
