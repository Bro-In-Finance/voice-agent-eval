/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { fetchWithRetry } from '../utils/retry.js';
import type { AuthConfig, RoleCredentials } from '../types.js';

/**
 * HTTP client with role-based auth, session caching, and automatic refresh.
 */
export class HttpClient {
  private sessions: Map<string, { cookie: string; refreshedAt: number }> =
    new Map();
  private baseUrl: string;
  private authConfig?: AuthConfig;

  constructor(baseUrl: string, authConfig?: AuthConfig) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.authConfig = authConfig;
  }

  /**
   * Get a session cookie for a role. Caches and reuses.
   */
  async getSession(role: string): Promise<string> {
    const cached = this.sessions.get(role);
    if (cached) return cached.cookie;

    const creds = this.authConfig?.roles?.[role];
    if (!creds) {
      throw new Error(
        `No credentials configured for role "${role}". ` +
          `Add auth.roles.${role} to your config.`
      );
    }

    return this.authenticate(role, creds);
  }

  /**
   * Force re-authenticate a role (for session refresh).
   */
  async refreshSession(role: string): Promise<string> {
    const creds = this.authConfig?.roles?.[role];
    if (!creds) return '';
    return this.authenticate(role, creds);
  }

  private async authenticate(
    role: string,
    creds: RoleCredentials
  ): Promise<string> {
    const url = `${this.baseUrl}${creds.endpoint}`;
    const response = await fetchWithRetry(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: creds.email,
        password: creds.password,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Auth failed for role "${role}": ${response.status} ${response.statusText}`
      );
    }

    const cookie =
      response.headers.get('set-cookie') || '';
    this.sessions.set(role, {
      cookie,
      refreshedAt: Date.now(),
    });

    return cookie;
  }

  /**
   * Build request headers with auth for a given role or bearer token.
   */
  buildHeaders(
    auth?: {
      type: 'bearer' | 'cookie' | 'custom';
      token?: string;
      cookie?: string;
      headers?: Record<string, string>;
    },
    sessionCookie?: string
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (auth?.type === 'bearer' && auth.token) {
      headers['Authorization'] = `Bearer ${auth.token}`;
    } else if (auth?.type === 'cookie' && (auth.cookie || sessionCookie)) {
      headers['Cookie'] = sessionCookie || auth.cookie || '';
    } else if (auth?.type === 'custom' && auth.headers) {
      Object.assign(headers, auth.headers);
    } else if (sessionCookie) {
      headers['Cookie'] = sessionCookie;
    }

    return headers;
  }
}
