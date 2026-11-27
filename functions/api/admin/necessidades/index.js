import { json, lerJson, texto, opcao } from '../../../../lib/http.js';

export function validarNecessidade(d) {
  return {
    categoria: opcao(d.categoria, ['remedio', 'utensilio', 'comida'], 'Categoria'),
    item: texto(d.item, { max: 120, obrigatorio: true, nome: 'o item' }),
    prioridade: opcao(d.prioridade || 'media', ['alta', 'media', 'baixa'], 'Prioridade'),
    ativo: d.ativo === false || d.ativo === 0 ? 0 : 1,
  };
}

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM necessidades
      ORDER BY ativo DESC, CASE prioridade WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, item`,
  ).all();
  return json(results);
}

export async function onRequestPost({ request, env }) {
  const n = validarNecessidade(await lerJson(request));
  const r = await env.DB.prepare('INSERT INTO necessidades (categoria, item, prioridade, ativo) VALUES (?,?,?,?) RETURNING id')
    .bind(n.categoria, n.item, n.prioridade, n.ativo)
    .first();
  return json({ id: r.id }, 201);
}
