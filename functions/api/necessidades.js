import { json } from '../../lib/http.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT id, categoria, item, prioridade FROM necessidades WHERE ativo = 1
      ORDER BY CASE prioridade WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, item`,
  ).all();
  return json(results);
}
