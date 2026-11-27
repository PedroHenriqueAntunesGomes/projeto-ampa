import { json, erro, lerJson, opcao, idParam } from '../../../../lib/http.js';

export async function onRequestPatch({ request, env, params }) {
  const id = idParam(params);
  const d = await lerJson(request);
  const status = opcao(d.status, ['nova', 'recebida', 'cancelada'], 'Status');
  const r = await env.DB.prepare('UPDATE ofertas_doacao SET status = ? WHERE id = ?').bind(status, id).run();
  if (!r.meta.changes) return erro('Oferta não encontrada.', 404);
  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  const id = idParam(params);
  await env.DB.prepare('DELETE FROM ofertas_doacao WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
