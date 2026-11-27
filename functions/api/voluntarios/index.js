import { json, erro, lerJson, texto, email, telefone, checarRobo } from '../../../lib/http.js';
import { limitar, ipDe } from '../../../lib/limite.js';

// Cadastro público de voluntário: entra como "pendente" até o admin aprovar.
export async function onRequestPost({ request, env }) {
  const d = await lerJson(request);
  checarRobo(d);
  await limitar(env, 'voluntario', ipDe(request), 5, 60);
  const interesses = Array.isArray(d.interesses) ? d.interesses.join(', ') : d.interesses;
  const v = {
    nome: texto(d.nome, { max: 80, obrigatorio: true, nome: 'seu nome' }),
    email: email(d.email),
    telefone: telefone(d.telefone),
    cidade: texto(d.cidade, { max: 80, nome: 'a cidade' }),
    disponibilidade: texto(d.disponibilidade, { max: 200, nome: 'a disponibilidade' }),
    interesses: texto(interesses, { max: 300, nome: 'os interesses' }),
    mensagem: texto(d.mensagem, { max: 1000, nome: 'a mensagem' }),
  };
  const existe = await env.DB.prepare('SELECT 1 FROM voluntarios WHERE email = ?').bind(v.email).first();
  if (existe) return erro('Este e-mail já tem cadastro. Consulte o status logo abaixo.', 409);
  await env.DB.prepare(
    'INSERT INTO voluntarios (nome, email, telefone, cidade, disponibilidade, interesses, mensagem) VALUES (?,?,?,?,?,?,?)',
  )
    .bind(v.nome, v.email, v.telefone, v.cidade, v.disponibilidade, v.interesses, v.mensagem)
    .run();
  return json({ ok: true, status: 'pendente' }, 201);
}
