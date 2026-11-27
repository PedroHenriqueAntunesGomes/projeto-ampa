import { json, lerJson, texto, opcao, checarRobo } from '../../lib/http.js';
import { limitar, ipDe } from '../../lib/limite.js';

// Doador avisa o que vai doar (remédio, utensílio ou comida).
export async function onRequestPost({ request, env }) {
  const d = await lerJson(request);
  checarRobo(d);
  await limitar(env, 'doacao', ipDe(request), 10, 60);
  const oferta = {
    categoria: opcao(d.categoria, ['remedio', 'utensilio', 'comida'], 'Categoria'),
    item: texto(d.item, { max: 120, obrigatorio: true, nome: 'o item' }),
    quantidade: texto(d.quantidade, { max: 60, nome: 'a quantidade' }),
    nome: texto(d.nome, { max: 80, obrigatorio: true, nome: 'seu nome' }),
    contato: texto(d.contato, { max: 120, obrigatorio: true, nome: 'o contato' }),
    forma: opcao(d.forma, ['entrega', 'retirada'], 'Forma de entrega'),
    observacao: texto(d.observacao, { max: 500, nome: 'a observação' }),
  };
  await env.DB.prepare(
    'INSERT INTO ofertas_doacao (categoria, item, quantidade, nome, contato, forma, observacao) VALUES (?,?,?,?,?,?,?)',
  )
    .bind(oferta.categoria, oferta.item, oferta.quantidade, oferta.nome, oferta.contato, oferta.forma, oferta.observacao)
    .run();
  return json({ ok: true }, 201);
}
