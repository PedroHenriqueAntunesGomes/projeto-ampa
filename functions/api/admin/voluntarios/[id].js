import { json, erro, lerJson, opcao, idParam } from '../../../../lib/http.js';

// Aprovar / recusar / voltar para pendente.
export async function onRequestPatch({ request, env, params }) {
  const id = idParam(params);
  const d = await lerJson(request);
  const status = opcao(d.status, ['pendente', 'aprovado', 'recusado'], 'Status');
  const r = await env.DB.prepare(
    `UPDATE voluntarios SET status = ?, avaliado_em = CASE WHEN ? = 'pendente' THEN NULL ELSE datetime('now') END WHERE id = ?`,
  )
    .bind(status, status, id)
    .run();
  if (!r.meta.changes) return erro('Voluntário não encontrado.', 404);
  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  const id = idParam(params);
  await env.DB.prepare('DELETE FROM voluntarios WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
