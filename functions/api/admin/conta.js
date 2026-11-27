import { json, erro, lerJson, email as validarEmail, HttpError } from '../../../lib/http.js';
import { verificarSenha, gerarHash, cookieSessao } from '../../../lib/auth.js';
import { limitar } from '../../../lib/limite.js';

// Admin logado troca o próprio e-mail de login e/ou a senha.
// Sempre exige a senha atual.
export async function onRequestPut({ request, env, data }) {
  const d = await lerJson(request);
  const senhaAtual = String(d.senha_atual ?? '');
  if (!senhaAtual) throw new HttpError('Digite sua senha atual.');
  await limitar(env, 'conta', data.admin, 10, 15);

  const admin = await env.DB.prepare('SELECT id, email, senha_hash FROM admins WHERE email = ?').bind(data.admin).first();
  if (!admin) return erro('Conta não encontrada. Faça login de novo.', 401);
  if (!(await verificarSenha(senhaAtual, admin.senha_hash))) return erro('Senha atual incorreta.', 403);

  const novoEmail = d.novo_email ? validarEmail(d.novo_email) : admin.email;
  const novaSenha = String(d.nova_senha ?? '');
  if (novaSenha) {
    if (novaSenha.length < 8) throw new HttpError('A nova senha precisa ter pelo menos 8 caracteres.');
    if (novaSenha.length > 200) throw new HttpError('A nova senha é muito longa.');
    if (novaSenha !== String(d.confirmar_senha ?? '')) throw new HttpError('A confirmação não confere com a nova senha.');
  }
  if (novoEmail === admin.email && !novaSenha) throw new HttpError('Nada para alterar.');

  if (novoEmail !== admin.email) {
    const existe = await env.DB.prepare('SELECT 1 FROM admins WHERE email = ?').bind(novoEmail).first();
    if (existe) throw new HttpError('Este e-mail já é usado por outro admin.', 409);
  }

  const hash = novaSenha ? await gerarHash(novaSenha) : admin.senha_hash;
  await env.DB.prepare('UPDATE admins SET email = ?, senha_hash = ? WHERE id = ?').bind(novoEmail, hash, admin.id).run();

  // Renova a sessão (o e-mail pode ter mudado).
  return json({ ok: true, email: novoEmail }, 200, { 'set-cookie': await cookieSessao(env, novoEmail, hash) });
}
