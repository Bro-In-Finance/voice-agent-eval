/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */

const SENSITIVE_PATTERNS = [
  /\b(sk-[a-zA-Z0-9]{20,})\b/g,
  /\b(ek_[a-zA-Z0-9]{20,})\b/g,
  /\b(Bearer\s+[a-zA-Z0-9._-]{20,})\b/g,
  /("password"\s*:\s*)"[^"]+"/g,
  /("token"\s*:\s*)"[^"]+"/g,
  /("apiKey"\s*:\s*)"[^"]+"/g,
  /("secret"\s*:\s*)"[^"]+"/g,
];

/**
 * Redact sensitive data (API keys, tokens, passwords) from a string.
 */
export function redact(input: string): string {
  let result = input;
  for (const pattern of SENSITIVE_PATTERNS) {
    result = result.replace(pattern, (match) => {
      if (match.startsWith('"')) {
        // JSON key-value: keep key, redact value
        const colonIdx = match.indexOf(':');
        return match.slice(0, colonIdx + 1) + '"[REDACTED]"';
      }
      // Standalone token
      return match.slice(0, 6) + '...[REDACTED]';
    });
  }
  return result;
}
