const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
let accessToken = sessionStorage.getItem('accessToken') || '';
let refreshToken = sessionStorage.getItem('refreshToken') || '';
let refreshPromise: Promise<void> | null = null;

function saveTokens(tokens: { accessToken: string; refreshToken: string }) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  sessionStorage.setItem('accessToken', accessToken);
  sessionStorage.setItem('refreshToken', refreshToken);
}

export function clearSession() {
  accessToken = '';
  refreshToken = '';
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('refreshToken');
  sessionStorage.removeItem('user');
}

export function hasSession() { return Boolean(accessToken); }
export function currentUser(): { username: string } | null {
  try { return JSON.parse(sessionStorage.getItem('user') || 'null'); }
  catch { return null; }
}

export async function api<T>(path: string, method = 'GET', body?: unknown, retry = true): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(method !== 'GET' && body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401 && retry && refreshToken && !path.startsWith('/auth/')) {
    if (!refreshPromise) {
      refreshPromise = api<{ accessToken: string; refreshToken: string }>('/auth/refresh', 'POST', { refreshToken }, false)
        .then(saveTokens).catch((error: unknown) => { clearSession(); throw error; })
        .finally(() => { refreshPromise = null; });
    }
    await refreshPromise;
    return api<T>(path, method, body, false);
  }
  const result = await response.json();
  if (!response.ok) {
    const message = typeof result.error === 'string' ? result.error : JSON.stringify(result.error);
    throw new Error(`${response.status}: ${message || 'Ошибка запроса'}`);
  }
  if (path === '/auth/login' || path === '/auth/register') {
    saveTokens(result.data);
    sessionStorage.setItem('user', JSON.stringify(result.data.user));
  }
  return result.data as T;
}

export async function logout() {
  try { await api('/auth/logout', 'POST', { refreshToken }); }
  finally { clearSession(); }
}
