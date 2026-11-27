import { json } from '../../../../lib/http.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM ofertas_doacao
      ORDER BY CASE status WHEN 'nova' THEN 0 WHEN 'recebida' THEN 1 ELSE 2 END, criado_em DESC, id DESC`,
  ).all();
  return json(results);
}
