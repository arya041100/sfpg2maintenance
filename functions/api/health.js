export async function onRequestGet() {
  return new Response(
    JSON.stringify({ ok: true, proxy: 'cloudflare-pages' }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
