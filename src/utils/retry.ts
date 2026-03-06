/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */

export interface RetryOptions {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  signal?: AbortSignal;
}

const DEFAULT_RETRY: RetryOptions = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
};

/**
 * Fetch with automatic retry on 429 and 5xx responses.
 * Respects Retry-After header when present.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: Partial<RetryOptions> = {}
): Promise<Response> {
  const opts = { ...DEFAULT_RETRY, ...options };

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    const response = await fetch(url, init);

    if (response.ok) return response;

    const isRetryable =
      response.status === 429 || response.status >= 500;

    if (!isRetryable || attempt === opts.maxRetries) {
      return response;
    }

    // Calculate delay
    let delay: number;
    const retryAfter = response.headers.get('Retry-After');
    if (retryAfter) {
      const parsed = parseInt(retryAfter, 10);
      delay = isNaN(parsed) ? opts.baseDelay : parsed * 1000;
    } else {
      delay = Math.min(
        opts.baseDelay * Math.pow(2, attempt),
        opts.maxDelay
      );
    }

    if (opts.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  throw new Error('fetchWithRetry: exhausted retries');
}
