const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Tokens = { accessToken: string; refreshToken: string };
type SessionUser = { id?: string; username: string; email?: string };

function read(key: string) {
  try { return sessionStorage.getItem(key) ?? ''; } catch { return ''; }
}
function write(key: string, value: string) {
  try { sessionStorage.setItem(key, value); } catch { /* storage unavailable */ }
}
function remove(key: string) {
  try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
}

let accessToken = read('accessToken');
let refreshToken = read('refreshToken');
let refreshPromise: Promise<void> | null = null;

function saveTokens(tokens: Tokens) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  write('accessToken', accessToken);
  write('refreshToken', refreshToken);
}

export function clearSession() {
  accessToken = '';
  refreshToken = '';
  remove('accessToken');
  remove('refreshToken');
  remove('user');
}

export function hasSession() {
  return Boolean(accessToken);
}

export function currentUser(): SessionUser | null {
  try { return JSON.parse(read('user') || 'null'); } catch { return null; }
}

function errorText(error: unknown): string {
  if (typeof error === 'string') return error;
  if (Array.isArray(error)) {
    return error
      .map((issue: { path?: unknown[]; message?: string }) => {
        const field = issue.path?.join('.');
        return field ? `${field}: ${issue.message}` : String(issue.message);
      })
      .join('; ');
  }
  return 'Ошибка запроса';
}

async function send<T>(path: string, method: string, body: unknown, allowRefresh: boolean): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'Не удалось связаться с сервером. Проверь, что бэкенд запущен.');
  }

  if (response.status === 401 && allowRefresh && refreshToken && !path.startsWith('/auth/')) {
    await refreshSession();
    return send<T>(path, method, body, false);
  }

  const payload = (await response.json().catch(() => null)) as { data?: T; error?: unknown } | null;
  if (!response.ok) throw new ApiError(response.status, errorText(payload?.error));
  return payload?.data as T;
}

function refreshSession() {
  refreshPromise ??= send<Tokens>('/auth/refresh', 'POST', { refreshToken }, false)
    .then(saveTokens)
    .catch((error: unknown) => {
      clearSession();
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return send<T>(path, method, body, true);
}

export async function signIn(mode: 'login' | 'register', values: Record<string, string>) {
  const data = await send<Tokens & { user: SessionUser }>(`/auth/${mode}`, 'POST', values, false);
  saveTokens(data);
  write('user', JSON.stringify(data.user));
}

export async function signOut() {
  try {
    if (refreshToken) await send('/auth/logout', 'POST', { refreshToken }, false);
  } catch {
    /* выход best-effort: сессию чистим в любом случае */
  } finally {
    clearSession();
  }
}
