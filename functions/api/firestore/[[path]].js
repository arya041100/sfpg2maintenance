const PROJECT_ID = 'quiet-philosophy-bwpgt';
const DATABASE_ID = 'ai-studio-ggpmaintenancere-a6684d38-74e7-4a42-a2c6-dd65187d9da6';
const FIRESTORE_DOCUMENTS_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PATCH', 'DELETE']);

function isSafeRelativePath(path) {
  if (path.includes('..') || path.includes('\\') || path.includes('//')) {
    return false;
  }
  return /^(|:(commit|runQuery)|users\/[a-zA-Z0-9_-]+|reports|reports\/[a-zA-Z0-9_-]+)$/.test(path);
}

export async function onRequest(context) {
  const method = context.request.method.toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    return new Response(
      JSON.stringify({ error: { message: 'METHOD_NOT_ALLOWED' } }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const incomingUrl = new URL(context.request.url);
  const relativePath = incomingUrl.pathname.replace(/^\/api\/firestore\/?/, '');
  if (!isSafeRelativePath(relativePath)) {
    return new Response(
      JSON.stringify({ error: { message: 'PATH_NOT_ALLOWED' } }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const suffix = relativePath.startsWith(':')
    ? relativePath
    : relativePath
      ? `/${relativePath}`
      : '';
  const targetUrl = `${FIRESTORE_DOCUMENTS_BASE}${suffix}${incomingUrl.search}`;

  const upstreamHeaders = new Headers();
  const authHeader = context.request.headers.get('authorization');
  if (authHeader) {
    upstreamHeaders.set('Authorization', authHeader);
  }
  const contentType = context.request.headers.get('content-type');
  if (contentType) {
    upstreamHeaders.set('Content-Type', contentType);
  }

  const hasBody = method === 'POST' || method === 'PATCH';
  const upstreamResponse = await fetch(targetUrl, {
    method,
    headers: upstreamHeaders,
    body: hasBody ? await context.request.text() : undefined,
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
