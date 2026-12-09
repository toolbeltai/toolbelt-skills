/**
 * The Toolbelt endpoints this CLI uses (Toolbelt 0.3 and later):
 *   POST /api/onboard               a trial account and its token (hosted service; self-hosted installs may not offer it)
 *   POST /api/onboard/claim         {email}: send a code to keep the trial account
 *   POST /api/onboard/claim/verify  {email, code}: the account is kept, its token no longer ends
 *   GET  /api/public-env            (no sign-in) the install's MCP URL and what sign-in offers
 *   GET  /api/usage/me              (signed in) what the account holds: also how a token is checked
 */

export interface OnboardResult {
  success: boolean;
  user: { id: string };
  mcpUrl: string;
  token: string;
  expiresAt: string;
  siteUrl?: string;
}

export interface PublicEnv {
  mcpUrl: string;
  signupEnabled?: boolean;
  selfServeEnabled?: boolean;
  emailEnabled?: boolean;
}

export interface Usage {
  apiCalls: { used: number; limit: number | null };
  storage: { used: number; limit: number | null };
  totalAssets: number;
}

export const DEFAULT_HOST = 'https://app.toolbelt.ai';
export const DEFAULT_SITE = 'https://toolbelt.ai';
const UA = 'toolbelt-cli';

export class ToolbeltApi {
  constructor(private host: string = DEFAULT_HOST) {}

  private url(path: string): string {
    return `${this.host.replace(/\/$/, '')}${path}`;
  }

  private async call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
    const headers: Record<string, string> = { 'user-agent': UA, accept: 'application/json' };
    if (init.body) headers['content-type'] = 'application/json';
    if (init.token) headers.authorization = `Bearer ${init.token}`;
    let r: Response;
    try {
      r = await fetch(this.url(path), { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
    } catch (e) {
      throw new ApiError(`can't reach ${this.host} (${(e as Error).message})`, 0);
    }
    const body = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok) {
      const errors = body.errors as unknown[] | undefined;
      const msg = (body.error as string) ?? (Array.isArray(errors) ? String(errors[0]) : undefined) ?? `HTTP ${r.status}`;
      throw new ApiError(msg, r.status);
    }
    return body as T;
  }

  /** A trial account. Fails with 403/404 on installs that don't offer self-serve sign-up. */
  onboard(): Promise<OnboardResult> {
    return this.call<OnboardResult>('/api/onboard', { method: 'POST', body: '{}' });
  }

  async claimSendOtp(token: string, email: string): Promise<void> {
    await this.call('/api/onboard/claim', { method: 'POST', token, body: JSON.stringify({ email }) });
  }

  async claimVerify(token: string, email: string, code: string): Promise<void> {
    await this.call('/api/onboard/claim/verify', { method: 'POST', token, body: JSON.stringify({ email, code }) });
  }

  publicEnv(): Promise<PublicEnv> {
    return this.call<PublicEnv>('/api/public-env');
  }

  /** Throws ApiError(401) when the token is wrong or has ended. */
  usage(token: string): Promise<Usage> {
    return this.call<Usage>('/api/usage/me', { token });
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
