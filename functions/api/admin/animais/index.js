import { json } from '../../../../lib/http.js';
import { comFoto, validarAnimal, arquivoEnviado, salvarFoto, lerFormulario } from '../../../../lib/animais.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM animais ORDER BY criado_em DESC, id DESC').all();
  return json(results.map(comFoto));
}

export async function onRequestPost({ request, env }) {
  const form = await lerFormulario(request);
  const a = validarAnimal(form);
  const arquivo = arquivoEnviado(form);
  const foto_key = arquivo ? await salvarFoto(env, arquivo) : null;
  const r = await env.DB.prepare(
    `INSERT INTO animais (nome, especie, sexo, porte, idade, descricao, castrado, vacinado, status, foto_key)
     VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id`,
  )
    .bind(a.nome, a.especie, a.sexo, a.porte, a.idade, a.descricao, a.castrado, a.vacinado, a.status, foto_key)
    .first();
  return json({ id: r.id }, 201);
}
