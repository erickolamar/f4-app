// Seul ce point d’entrée relie F4 à la caisse partagée. Le stockage personnel reste local.
const F4 = 'https://f4-jyo-premium.vercel.app';
const CONNECT = 'https://f4-connect-invitation.clark-banaken.chatgpt.site';

module.exports = async function connect(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const fail = (status, error) => res.status(status).end(JSON.stringify({error}));
  if (req.method !== 'POST' || req.headers.origin !== F4 || req.headers['x-f4'] !== 'connect'
      || req.headers['content-type'] !== 'application/json') {
    return fail(403, 'Origine non autorisée.');
  }
  const snapshot = req.headers['x-f4-programme'] === '1';
  const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  if (!body || Buffer.byteLength(body) > (snapshot ? 680000 : 8192)) {
    return fail(413, 'Vérifiez la taille du programme.');
  }
  // Ne transférer ni les cookies Vercel ni les autres en-têtes du navigateur.
  const cookie = (req.headers.cookie || '').match(/(?:^|;\s*)(__Host-f4trial=[a-f0-9]{64})(?:;|$)/)?.[1];
  const headers = {'Content-Type':'application/json','X-F4':'connect',Origin:CONNECT};
  if (snapshot) headers['X-F4-Programme'] = '1';
  if (cookie) headers.Cookie = cookie;
  try {
    const r = await fetch(CONNECT + '/api/connect', {
      method:'POST', headers, body, redirect:'error', signal:AbortSignal.timeout(9000)
    });
    if (!r.headers.get('content-type')?.includes('application/json')) throw Error();
    const data = await r.json();
    const session = r.headers.get('set-cookie')?.match(/^__Host-f4trial=([a-f0-9]{64}|);[^,]*?Max-Age=(\d+)/i);
    if (session) res.setHeader('Set-Cookie', '__Host-f4trial='+session[1]+'; Path=/; Max-Age='+session[2]+'; HttpOnly; Secure; SameSite=Strict');
    return res.status(r.status).end(JSON.stringify(data));
  } catch {
    return fail(502, 'Connect est temporairement indisponible. Actualisez le programme avant de réessayer.');
  }
};
