import { json, erro, lerJson, idParam } from '../../../../lib/http.js';
import { validarNecessidade } from './index.js';

export async function onRequestPut({ request, env, params }) {
  const id = idParam(params);
  const n = validarNecessidade(await lerJson(request));
  const r = await env.DB.prepare('UPDATE necessidades SET categoria=?, item=?, prioridade=?, ativo=? WHERE id=?')
    .bind(n.categoria, n.item, n.prioridade, n.ativo, id)
    .run();
  if (!r.meta.changes) return erro('Item não encontrado.', 404);
  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  const id = idParam(params);
  await env.DB.prepare('DELETE FROM necessidades WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
