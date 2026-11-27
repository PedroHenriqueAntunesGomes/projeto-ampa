import { json } from '../../lib/http.js';
import { comFoto } from '../../lib/animais.js';

// Lista pública: só animais disponíveis para adoção.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT id, nome, especie, sexo, porte, idade, descricao, castrado, vacinado, foto_key, criado_em
       FROM animais WHERE status = 'disponivel' ORDER BY criado_em DESC, id DESC`,
  ).all();
  return json(results.map(comFoto));
}
