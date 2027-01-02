const FIREBASE_AUTH_ORIGIN = 'https://quiet-philosophy-bwpgt.firebaseapp.com';
const FIREBASE_AUTH_HOST = 'quiet-philosophy-bwpgt.firebaseapp.com';
const ALLOWED_PREFIX = '/__/firebase/';

const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'cf-connecting-ip',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'cf-worker',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
]);

export async function onRequest(context) {
  const incomingUrl = new URL(context.request.url);
  if (!incomingUrl.pathname.startsWith(ALLOWED_PREFIX)) {
    return new Response('Not Found', { status: 404 });
  }

  const targetUrl = new URL(
    incomingUrl.pathname + incomingUrl.search,
    FIREBASE_AUTH_ORIGIN
  );

  const upstreamHeaders = new Headers();
  context.request.headers.forEach((value, key) => {
    if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      upstreamHeaders.set(key, value);
    }
  });
  upstreamHeaders.set('Host', FIREBASE_AUTH_HOST);

  const method = context.request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';

  const upstreamResponse = await fetch(targetUrl.toString(), {
    method,
    headers: upstreamHeaders,
    body: hasBody ? context.request.body : undefined,
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  const location = responseHeaders.get('location');
  if (location && location.startsWith(`${FIREBASE_AUTH_ORIGIN}${ALLOWED_PREFIX}`)) {
    responseHeaders.set(
      'location',
      location.replace(FIREBASE_AUTH_ORIGIN, incomingUrl.origin)
    );
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  });
}
