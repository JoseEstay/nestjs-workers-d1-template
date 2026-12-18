// Genera una migración nueva para D1 comparando prisma/schema.prisma con su versión
// del último commit (o desde cero si no hay commits).
// Uso: pnpm db:diff <nombre>   ->  migrations/000N_<nombre>.sql
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';

const name = process.argv[2];
if (!name) {
  console.error('Uso: pnpm db:diff <nombre_de_la_migracion>');
  process.exit(1);
}

let from = '--from-empty';
const previous = '.prisma-previous.prisma';
try {
  const content = execSync('git show HEAD:prisma/schema.prisma', { stdio: ['ignore', 'pipe', 'ignore'] });
  writeFileSync(previous, content);
  from = `--from-schema=${previous}`;
} catch {
  console.log('Sin versión previa en git: se genera desde cero.');
}

const sql = execSync(
  `npx prisma migrate diff ${from} --to-schema=prisma/schema.prisma --script`,
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
if (existsSync(previous)) unlinkSync(previous);

if (!sql.trim() || sql.includes('This is an empty migration')) {
  console.log('No hay cambios en el schema.');
  process.exit(0);
}

const next = String(readdirSync('migrations').filter(f => f.endsWith('.sql')).length + 1).padStart(4, '0');
const file = `migrations/${next}_${name}.sql`;
writeFileSync(file, `-- Generado con pnpm db:diff ${name}\n${sql}`);
console.log(`Creada ${file}. Revísala (índices parciales, CHECK) y aplica con pnpm db:migrate:local`);
