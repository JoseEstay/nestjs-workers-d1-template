const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'currentpassword',
  'token',
  'cookie',
  'set-cookie',
  'authorization',
  'secret',
  'bankdetails',
  'url',
  'uploadurl',
  'signedurl',
]);

/** Reemplaza por "[REDACTED]" los valores de claves sensibles, a cualquier profundidad. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.map(item => redact(item, depth + 1));
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    output[key] = SENSITIVE_KEYS.has(key.toLowerCase())
      ? '[REDACTED]'
      : redact(item, depth + 1);
  }
  return output;
}
