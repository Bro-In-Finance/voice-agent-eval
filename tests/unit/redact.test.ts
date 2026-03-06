/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import { redact } from '../../src/utils/redact.js';

describe('redact', () => {
  it('redacts OpenAI API keys', () => {
    const input = 'Using key sk-abc123def456ghi789jkl0123456789012345';
    const result = redact(input);
    expect(result).not.toContain('abc123');
    expect(result).toContain('[REDACTED]');
  });

  it('redacts Bearer tokens', () => {
    const input = 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.data';
    const result = redact(input);
    expect(result).toContain('[REDACTED]');
  });

  it('redacts JSON password fields', () => {
    const input = '{"password": "my-secret-pass"}';
    const result = redact(input);
    expect(result).not.toContain('my-secret-pass');
    expect(result).toContain('[REDACTED]');
  });

  it('preserves non-sensitive data', () => {
    const input = 'Hello, the weather is nice today.';
    expect(redact(input)).toBe(input);
  });
});
