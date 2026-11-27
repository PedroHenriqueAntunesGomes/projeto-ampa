export async function onRequestGet({ params, env }) {
  const chave = String(params.key || '');
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(chave)) return new Response('Não encontrado', { status: 404 });
  const obj = await env.FOTOS.get(chave);
  if (!obj) return new Response('Não encontrado', { status: 404 });
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType || 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
