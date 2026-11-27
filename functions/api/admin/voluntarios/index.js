import { json } from '../../../../lib/http.js';

export async function onRequestGet({ env, request }) {
  const status = new URL(request.url).searchParams.get('status');
  const filtro = ['pendente', 'aprovado', 'recusado'].includes(status) ? status : null;
  const sql = `SELECT * FROM voluntarios ${filtro ? 'WHERE status = ?' : ''} ORDER BY criado_em DESC, id DESC`;
  const stmt = env.DB.prepare(sql);
  const { results } = await (filtro ? stmt.bind(filtro) : stmt).all();
  return json(results);
}
