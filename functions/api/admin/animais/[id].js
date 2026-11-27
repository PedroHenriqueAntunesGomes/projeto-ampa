import { json, erro, lerJson, opcao, idParam } from '../../../../lib/http.js';
import {
  STATUS, validarAnimal, arquivoEnviado, salvarFoto, apagarFoto, lerFormulario,
} from '../../../../lib/animais.js';

async function buscar(env, id) {
  return env.DB.prepare('SELECT id, foto_key FROM animais WHERE id = ?').bind(id).first();
}

// Editar todos os dados (multipart, foto opcional).
export async function onRequestPut({ request, env, params }) {
  const id = idParam(params);
  const atual = await buscar(env, id);
  if (!atual) return erro('Animal não encontrado.', 404);
  const form = await lerFormulario(request);
  const a = validarAnimal(form);
  const arquivo = arquivoEnviado(form);
  let foto_key = atual.foto_key;
  if (arquivo) foto_key = await salvarFoto(env, arquivo);
  else if (form.get('remover_foto') === '1') foto_key = null;

  await env.DB.prepare(
    `UPDATE animais SET nome=?, especie=?, sexo=?, porte=?, idade=?, descricao=?, castrado=?, vacinado=?, status=?, foto_key=?
      WHERE id=?`,
  )
    .bind(a.nome, a.especie, a.sexo, a.porte, a.idade, a.descricao, a.castrado, a.vacinado, a.status, foto_key, id)
    .run();
  if (foto_key !== atual.foto_key) await apagarFoto(env, atual.foto_key);
  return json({ ok: true });
}

// Mudança rápida de status (disponível / adotado / oculto).
export async function onRequestPatch({ request, env, params }) {
  const id = idParam(params);
  const d = await lerJson(request);
  const status = opcao(d.status, STATUS, 'Status');
  const r = await env.DB.prepare('UPDATE animais SET status = ? WHERE id = ?').bind(status, id).run();
  if (!r.meta.changes) return erro('Animal não encontrado.', 404);
  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  const id = idParam(params);
  const atual = await buscar(env, id);
  if (!atual) return erro('Animal não encontrado.', 404);
  await env.DB.prepare('DELETE FROM animais WHERE id = ?').bind(id).run();
  await apagarFoto(env, atual.foto_key);
  return json({ ok: true });
}
