import { json, erro, lerJson, texto, HttpError } from '../../../lib/http.js';
import { verificarSenha, cookieSessao } from '../../../lib/auth.js';
import { ipDe, contar, registrar, limpar } from '../../../lib/limite.js';

// Hash falso para gastar o mesmo tempo quando o e-mail não existe.
const HASH_FALSO = `pbkdf2$100000$${'0'.repeat(32)}$${'0'.repeat(64)}`;
const JANELA = 15; // minutos
const MAX_POR_IP = 10; // erros por IP na janela
const MAX_POR_EMAIL = 20; // erros por conta na janela (ataque vindo de vários IPs)

export async function onRequestPost({ request, env }) {
  const ip = `ip:${ipDe(request)}`;
  const d = await lerJson(request);
  const emailInformado = texto(d.email, { max: 200, obrigatorio: true, nome: 'o e-mail' }).toLowerCase();
  const senha = String(d.senha ?? '');
  if (!senha || senha.length > 200) throw new HttpError('Preencha a senha.');
  const conta = `email:${emailInformado}`;

  if ((await contar(env, 'login', ip, JANELA)) >= MAX_POR_IP || (await contar(env, 'login', conta, JANELA)) >= MAX_POR_EMAIL) {
    return erro(`Muitas tentativas. Aguarde ${JANELA} minutos.`, 429);
  }

  const admin = await env.DB.prepare('SELECT email, senha_hash FROM admins WHERE email = ?').bind(emailInformado).first();
  const senhaOk = await verificarSenha(senha, admin ? admin.senha_hash : HASH_FALSO);

  if (!admin || !senhaOk) {
    await registrar(env, 'login', ip, conta);
    return erro('E-mail ou senha incorretos.', 401);
  }
  await limpar(env, 'login', ip, conta);
  return json({ ok: true }, 200, { 'set-cookie': await cookieSessao(env, admin.email, admin.senha_hash) });
}
