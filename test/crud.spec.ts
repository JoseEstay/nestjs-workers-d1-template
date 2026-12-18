import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';

// Flujo completo en un solo test: en el entorno de pruebas, el estado de D1 y de los
// Durable Objects se reinicia entre tests, así que el flujo debe ocurrir dentro del mismo it().
describe('Autenticación + CRUD', () => {
  it('registra un usuario y crea un item con su sesión', async () => {
    const signUp = await SELF.fetch('https://example.com/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', email: 'test@example.com', password: 'clave-segura-123' }),
    });
    expect(signUp.status).toBe(200);
    const cookie = signUp.headers.get('set-cookie')?.split(';')[0] ?? '';

    const created = await SELF.fetch('https://example.com/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ title: 'Item de prueba' }),
    });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ title: 'Item de prueba', done: false });

    const invalid = await SELF.fetch('https://example.com/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ title: '' }),
    });
    expect(invalid.status).toBe(400);
  });
});
