import { json, erro, lerJson, email, telefone, soDigitos } from '../../../lib/http.js';
import { lerConfig } from '../../../lib/config.js';
import { limitar, ipDe } from '../../../lib/limite.js';

// Consulta de status: exige e-mail + telefone do cadastro.
// Só quem foi aprovado pelo admin recebe o link do grupo e o aviso para voluntários.
export async function onRequestPost({ request, env }) {
  await limitar(env, 'status_voluntario', ipDe(request), 10, 15);
  const d = await lerJson(request);
  const e = email(d.email);
  const tel = soDigitos(telefone(d.telefone));
  const v = await env.DB.prepare('SELECT nome, telefone, status FROM voluntarios WHERE email = ?').bind(e).first();
  if (!v || soDigitos(v.telefone) !== tel) return erro('Cadastro não encontrado. Confira o e-mail e o telefone.', 404);

  const resposta = { nome: v.nome.split(' ')[0], status: v.status };
  if (v.status === 'aprovado') {
    const cfg = await lerConfig(env);
    resposta.grupo = /^https?:\/\//.test(cfg.link_grupo_voluntarios) ? cfg.link_grupo_voluntarios : '';
    resposta.aviso = cfg.aviso_voluntarios;
  }
  return json(resposta);
}
