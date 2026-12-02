// Lightweight liveness endpoint for the container healthcheck (no Directus/auth calls).
export const GET = () => new Response('ok', { headers: { 'cache-control': 'no-store' } });
