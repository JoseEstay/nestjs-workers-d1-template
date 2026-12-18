// NestJS intenta cargar paquetes opcionales (microservicios, socket.io, etc.).
// En Workers no se usan: wrangler.jsonc los redirige (alias) a este módulo vacío.
throw new Error('Este paquete no está disponible en Cloudflare Workers');
