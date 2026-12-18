import { describe, expect, it } from 'vitest';

import { redact } from '../src/common/redact';

describe('redact', () => {
  it('oculta valores sensibles a cualquier profundidad', () => {
    const result = redact({
      email: 'a@b.cl',
      password: '123',
      nested: { bankDetails: { account: '999' }, title: 'ok' },
    });
    expect(result).toEqual({
      email: 'a@b.cl',
      password: '[REDACTED]',
      nested: { bankDetails: '[REDACTED]', title: 'ok' },
    });
  });
});
