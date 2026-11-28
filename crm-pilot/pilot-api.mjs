const project = document.querySelector('meta[name="suelo-supabase-url"]')?.content;
const publishable = document.querySelector('meta[name="suelo-supabase-key"]')?.content;
export const cloudDemo = Boolean(project && publishable);
export const pilotPage = new URL('../piloto-chat/index.html', import.meta.url).pathname;
export const crmPage = cloudDemo ? new URL('../crm/index.html', import.meta.url).pathname : '/';

const tokenKey = 'suelo-crm-supabase-session';
let refresh;
function tokens() {
  try { return JSON.parse(sessionStorage.getItem(tokenKey) ?? 'null'); }
  catch { return null; }
}

function auth(path, payload, accessToken) {
  return fetch(project + '/auth/v1/' + path, {
    method: 'POST', cache: 'no-store',
    headers: { apikey: publishable, 'content-type': 'application/json',
      ...(accessToken ? { authorization: 'Bearer ' + accessToken } : {}) },
    body: JSON.stringify(payload)
  });
}

async function saveTokens(response) {
  if (!response.ok) return null;
  const data = await response.json();
  const session = { access_token: data.access_token, refresh_token: data.refresh_token,
    expires: Date.now() + Number(data.expires_in) * 1000 };
  sessionStorage.setItem(tokenKey, JSON.stringify(session));
  return session;
}

const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });

async function activeTokens() {
  const session = tokens();
  if (!session || session.expires > Date.now() + 30000) return session;
  refresh ??= auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
    .then(async (response) => {
      if (response.status >= 500) throw new Error('auth_unavailable');
      const updated = await saveTokens(response);
      if (!updated) sessionStorage.removeItem(tokenKey);
      return updated;
    }).finally(() => { refresh = undefined; });
  return refresh;
}

export async function crmRequest(path, payload) {
  const request = payload === undefined ? {} : {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
  };
  if (!cloudDemo) return fetch(path, { ...request, credentials: 'same-origin', cache: 'no-store' });

  if (path === '/api/login') {
    const response = await auth('token?grant_type=password', { email: payload.email, password: payload.token });
    if (response.status === 429) return Response.json({ error: 'rate_limited' }, { status: 429 });
    if (!await saveTokens(response)) return unauthorized();
    const verified = await crmRequest('/api/session');
    if (!verified.ok) sessionStorage.removeItem(tokenKey);
    return verified;
  }
  if (path === '/api/logout') {
    const session = tokens();
    sessionStorage.removeItem(tokenKey);
    if (session) await auth('logout?scope=local', {}, session.access_token).catch(() => {});
    return Response.json({});
  }
  const session = await activeTokens();
  if (!session) return unauthorized();
  return fetch(project + '/functions/v1/suelo-crm' + path.slice('/api'.length), {
    ...request, cache: 'no-store',
    headers: { ...request.headers, apikey: publishable, authorization: 'Bearer ' + session.access_token }
  });
}
