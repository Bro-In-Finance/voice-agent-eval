/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 *
 * Voice client (Phase 2) — headless WebRTC via @roamhq/wrtc.
 * This is a placeholder that will be implemented in Phase 2.
 */
import type { ConnectionConfig, ToolResult } from '../types.js';

export interface VoiceClientResponse {
  transcript: string;
  toolResults: ToolResult[];
  latencyMs: number;
  error?: string;
}

export class VoiceClient {
  constructor(
    _connection: ConnectionConfig,
    _headers: Record<string, string>
  ) {
    // Phase 2: Will use @roamhq/wrtc for headless WebRTC
  }

  async send(
    _message: string,
    _timeoutMs: number
  ): Promise<VoiceClientResponse> {
    return {
      transcript: '',
      toolResults: [],
      latencyMs: 0,
      error:
        'Voice client is not yet implemented. ' +
        'Voice testing will be available in Phase 2. ' +
        'Install @roamhq/wrtc for headless WebRTC support.',
    };
  }
}
