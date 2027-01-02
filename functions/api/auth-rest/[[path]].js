const ENDPOINT_MAP = {
  signInWithPassword: 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',
  signUp: 'https://identitytoolkit.googleapis.com/v1/accounts:signUp',
  update: 'https://identitytoolkit.googleapis.com/v1/accounts:update',
  sendOobCode: 'https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode',
  lookup: 'https://identitytoolkit.googleapis.com/v1/accounts:lookup',
  token: 'https://securetoken.googleapis.com/v1/token',
};

export async function onRequestPost(context) {
  const url = new URL(context.request.url);
  const action = url.pathname.replace(/^\/api\/auth-rest\/?/, '').replace(/\/+$/, '');
  const baseEndpoint = ENDPOINT_MAP[action];

  if (!baseEndpoint) {
    return new Response(
      JSON.stringify({ error: { message: 'ENDPOINT_NOT_ALLOWED' } }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const rawKey = (context.env?.FIREBASE_API_KEY || url.searchParams.get('key') || '').trim();
  if (!rawKey || !/^[A-Za-z0-9_-]{20,80}$/.test(rawKey)) {
    return new Response(
      JSON.stringify({ error: { message: 'MISSING_API_KEY' } }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const upstreamUrl = `${baseEndpoint}?key=${encodeURIComponent(rawKey)}`;
  const contentType = context.request.headers.get('content-type') || 'application/json';
  const bodyText = await context.request.text();

  const upstreamResponse = await fetch(upstreamUrl, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: bodyText,
  });

  const responseText = await upstreamResponse.text();
  return new Response(responseText, {
    status: upstreamResponse.status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
