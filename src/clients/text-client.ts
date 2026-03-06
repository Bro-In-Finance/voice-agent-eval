/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { fetchWithRetry } from '../utils/retry.js';
import { createTimeoutController } from '../utils/timeout.js';
import type {
  SSEEvent,
  ToolResult,
  ConnectionConfig,
} from '../types.js';

export interface TextClientResponse {
  responseText: string;
  toolResults: ToolResult[];
  events: SSEEvent[];
  latencyMs: number;
  error?: string;
}

/**
 * SSE streaming text client.
 * Parses event:/data: line pairs from any agent SSE endpoint.
 */
export class TextClient {
  private endpoint: string;
  private headers: Record<string, string>;

  constructor(connection: ConnectionConfig, headers: Record<string, string>) {
    this.endpoint = connection.endpoint || '';
    this.headers = headers;
  }

  /**
   * Send a message to the agent and collect the streamed response.
   */
  async send(
    message: string,
    timeoutMs: number
  ): Promise<TextClientResponse> {
    const { controller, clear } = createTimeoutController(timeoutMs);
    const start = Date.now();

    try {
      const response = await fetchWithRetry(
        this.endpoint,
        {
          method: 'POST',
          headers: this.headers,
          body: JSON.stringify({ message }),
          signal: controller.signal,
        },
        { signal: controller.signal }
      );

      if (!response.ok) {
        return {
          responseText: '',
          toolResults: [],
          events: [],
          latencyMs: Date.now() - start,
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const body = response.body;
      if (!body) {
        return {
          responseText: '',
          toolResults: [],
          events: [],
          latencyMs: Date.now() - start,
          error: 'No response body',
        };
      }

      return await this.parseSSEStream(body, start);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : String(err);
      return {
        responseText: '',
        toolResults: [],
        events: [],
        latencyMs: Date.now() - start,
        error: msg,
      };
    } finally {
      clear();
    }
  }

  private async parseSSEStream(
    body: ReadableStream<Uint8Array>,
    startTime: number
  ): Promise<TextClientResponse> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let responseText = '';
    const toolResults: ToolResult[] = [];
    const events: SSEEvent[] = [];
    let currentEvent = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();

          if (trimmed === '') {
            currentEvent = '';
            continue;
          }

          if (trimmed.startsWith('event:')) {
            currentEvent = trimmed.slice(6).trim();
            continue;
          }

          if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim();
            if (dataStr === '[DONE]') continue;

            let data: unknown;
            try {
              data = JSON.parse(dataStr);
            } catch {
              data = dataStr;
            }

            const eventName = currentEvent || 'message';
            events.push({ event: eventName, data });

            // Accumulate text content
            if (
              eventName === 'delta' ||
              eventName === 'content'
            ) {
              const d = data as Record<string, unknown>;
              const text =
                (d.content as string) ||
                (d.text as string) ||
                '';
              responseText += text;
            }

            // Collect tool results
            if (eventName === 'tool_result') {
              const d = data as Record<string, unknown>;
              toolResults.push({
                name: d.name as string,
                id: d.id as string | undefined,
                success: d.success as boolean,
                result: d.result,
                error: d.error as string | undefined,
              });
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return {
      responseText,
      toolResults,
      events,
      latencyMs: Date.now() - startTime,
    };
  }
}
