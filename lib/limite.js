// Limite de tentativas guardado no D1 (contra força bruta e spam).
import { HttpError } from './http.js';

export const ipDe = (request) => request.headers.get('cf-connecting-ip') || 'local';

export async function contar(env, acao, chave, minutos) {
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM limites WHERE acao = ? AND chave = ? AND quando > datetime('now', ?)",
  )
    .bind(acao, chave, `-${minutos} minutes`)
    .first();
  return r.n;
}

export async function registrar(env, acao, ...chaves) {
  await env.DB.batch([
    ...chaves.map((c) => env.DB.prepare('INSERT INTO limites (acao, chave) VALUES (?, ?)').bind(acao, c)),
    env.DB.prepare("DELETE FROM limites WHERE quando < datetime('now', '-1 day')"),
  ]);
}

export async function limpar(env, acao, ...chaves) {
  await env.DB.batch(chaves.map((c) => env.DB.prepare('DELETE FROM limites WHERE acao = ? AND chave = ?').bind(acao, c)));
}

// Conta esta tentativa e recusa se passou de `max` em `minutos`.
export async function limitar(env, acao, chave, max, minutos) {
  if ((await contar(env, acao, chave, minutos)) >= max) {
    throw new HttpError(`Muitas tentativas. Aguarde ${minutos} minutos e tente de novo.`, 429);
  }
  await registrar(env, acao, chave);
}
