# NestJS + Prisma 7 + D1 en Cloudflare Workers — template

Backend listo para reusar: **NestJS 12** corriendo en **Cloudflare Workers**, con **Prisma 7 + D1**, login con **better-auth**, tiempo real con **Durable Objects (WebSocket)**, archivos en **R2**, correo con **Resend** y tests con **Vitest** dentro del runtime real de Workers.

Trae un módulo de ejemplo (`items`) con CRUD protegido por sesión, validación y eventos en tiempo real, para copiar su forma al crear módulos nuevos.

## Qué incluye

| Pieza | Herramienta | Dónde |
|---|---|---|
| Framework | NestJS 12 (adaptador Express) vía `nestjs-cloudflare` | `src/runtime.ts`, `src/index.ts` |
| Base de datos | Cloudflare D1 + Prisma 7 (`@prisma/adapter-d1`) | `prisma/schema.prisma`, `src/prisma/` |
| Migraciones | SQL en `migrations/`, aplicadas con Wrangler | `migrations/`, `scripts/db-diff.mjs` |
| Login | better-auth (email + contraseña, campo `role`) | `src/auth/` |
| Tiempo real | Durable Objects con WebSocket hibernation | `src/realtime/` |
| Archivos | R2 privado + URLs firmadas temporales | `src/storage/` |
| Correo | Resend (se salta si no hay API key) | `src/mail/` |
| Logs | Logger de Nest en JSON → Workers Logs, con datos sensibles ocultos | `src/common/` |
| Tests | Vitest + `@cloudflare/vitest-plugin` | `test/` |
| CI/CD | GitHub Actions: tipos → tests → dry-run → deploy | `.github/workflows/ci.yml` |

Sin Docker: Wrangler compila, simula Cloudflare en local y despliega.

## Requisitos

- Node.js 22 o superior (probado con 24)
- pnpm 10
- Cuenta de Cloudflare (`pnpm wrangler login`)

## Empezar

```bash
pnpm install
cp .dev.vars.example .dev.vars          # y pon un BETTER_AUTH_SECRET de 32+ caracteres
pnpm wrangler d1 create mi-app-db       # copia el database_id que imprime
```

En `wrangler.jsonc` cambia:

- `name` → nombre de tu Worker
- `d1_databases[0].database_name` y `database_id` → lo que imprimió el comando anterior
- `r2_buckets[0].bucket_name` → nombre de tu bucket

Luego:

```bash
pnpm db:migrate:local    # crea las tablas en la D1 local (.wrangler/)
pnpm dev                 # http://localhost:8787
```

Prueba rápida:

```bash
curl http://localhost:8787/health
curl -i -X POST http://localhost:8787/api/auth/sign-up/email \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ana","email":"ana@mail.com","password":"clave-segura-123"}'
```

## Scripts

| Script | Qué hace |
|---|---|
| `pnpm dev` | Compila y levanta `wrangler dev` (D1, R2 y Durable Objects simulados en local) |
| `pnpm build` | `prisma generate` + `tsc` + copia los archivos `.wasm` de Prisma a `dist/` |
| `pnpm test` | Compila y corre Vitest dentro del runtime de Workers |
| `pnpm typecheck` | Revisa tipos sin compilar |
| `pnpm check` | Tipos + tests + deploy simulado (lo mismo que corre CI) |
| `pnpm db:diff <nombre>` | Crea `migrations/000N_<nombre>.sql` comparando el schema con el del último commit |
| `pnpm db:migrate:local` | Aplica migraciones a la D1 local |
| `pnpm db:migrate:remote` | Aplica migraciones a la D1 real |
| `pnpm deploy` | Compila y despliega |

## Cambiar la base de datos (flujo diario)

1. Edita `prisma/schema.prisma`.
2. `pnpm db:diff agregar_campo` → genera el SQL de la migración.
3. Revisa el SQL (Prisma no genera índices parciales ni `CHECK`; agrégalos a mano si los necesitas).
4. `pnpm db:migrate:local` y `pnpm build`.
5. Haz commit del schema **y** de la migración juntos (`db:diff` compara contra el último commit).

Las tablas de better-auth (`user`, `session`, `account`, `verification`) están en `migrations/0001_auth.sql` y **no** en Prisma: las maneja better-auth. Desde Prisma solo guarda el `id` del usuario (por ejemplo `ownerId`).

## Crear un módulo nuevo

Copia `src/items/` como referencia:

- **DTOs** con `class-validator` → la validación es global (`whitelist`, `forbidNonWhitelisted`).
- **Service** usa `PrismaService` (inyectable en cualquier módulo).
- **Controller**: todas las rutas exigen sesión por defecto. Usa `@Public()` para abrir una ruta, `@Roles('ADMIN')` para limitarla y `@CurrentUser()` para leer el usuario.
- Tiempo real: después de guardar en D1, `realtime.publish('sala', { event, data })`.
- Registra el módulo en `src/app.module.ts`.

## Tiempo real

El cliente se conecta con su cookie de sesión:

```js
const ws = new WebSocket('ws://localhost:8787/live?room=user:<id>');
ws.onmessage = (e) => console.log(JSON.parse(e.data));
ws.send(JSON.stringify({ event: 'ping', data: 'hola' }));  // responde { event: 'pong' }
```

Cada sala es un Durable Object. Sin sesión responde 401; sin `room`, 400. Si una sala debe ser privada, revisa permisos en `src/index.ts` antes de reenviar al Durable Object.

## Archivos (R2)

`StorageService` sube, lee y borra usando el binding `FILES`. Para links temporales (`signedUrl`) crea un token de API de R2 y define `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y `R2_BUCKET_NAME`.

```bash
pnpm wrangler r2 bucket create mi-app-files
```

## Deploy

Primera vez, a mano:

```bash
pnpm wrangler secret put BETTER_AUTH_SECRET
pnpm wrangler secret put RESEND_API_KEY      # opcional
pnpm db:migrate:remote
pnpm deploy
```

En `wrangler.jsonc` → `vars`, cambia `FRONTEND_URL` y `BETTER_AUTH_URL` a las URLs reales.

Después, GitHub Actions lo hace solo al hacer merge a `main`. Si el workflow aún está en `ci/ci.yml`, muévelo a su lugar:

```bash
mkdir -p .github/workflows && mv ci/ci.yml .github/workflows/ci.yml && rmdir ci
```

En el repo configura:

- Secrets: `CLOUDFLARE_API_TOKEN` (permisos Workers Scripts, D1 y R2: Edit) y `CLOUDFLARE_ACCOUNT_ID`.
- Environment `production` (opcional: con aprobación manual).
- Branch protection en `main` exigiendo el check **Tipos, tests y build**, para que nada roto llegue a `main`.

## Cosas a saber (ya resueltas en el template)

- **Solo Express**: Fastify no funciona en Workers.
- **Se compila con `tsc` antes de Wrangler**: esbuild no emite los metadatos de decoradores que Nest necesita.
- **No tipar parámetros inyectados con tipos de Workers** (`D1Database`, `R2Bucket`…): con `emitDecoratorMetadata` se vuelven referencias en tiempo de ejecución y fallan. Usa `unknown` y castea dentro (ver `PrismaService`).
- **D1 no tiene transacciones interactivas**: usa `prisma.$transaction([...])` en lote o un `UPDATE ... WHERE` condicional para evitar carreras.
- **El guard global también corre en WebSockets**: por eso `AuthGuard` ignora contextos que no son HTTP.
- **Tamaño**: el bundle comprimido pesa ~2,3 MB (límite 3 MB en el plan gratis, 10 MB en el pagado).
- **Tests**: el estado de D1 se reinicia entre tests; un flujo completo (registro → crear → leer) va dentro de un mismo `it()`, idealmente en su propio archivo (ver `test/crud.spec.ts`).

## Adaptarlo a un proyecto nuevo

1. Renombra `name` en `package.json` y `wrangler.jsonc`.
2. Ajusta los roles en `src/auth/auth.ts` (`USER_ROLES`) y el default en `migrations/0001_auth.sql`.
3. Borra `src/items/`, su migración y el modelo `Item` cuando tengas tus propios módulos.
