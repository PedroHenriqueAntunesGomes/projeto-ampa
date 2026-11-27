// Senhas (PBKDF2) e sessão do admin (cookie assinado com HMAC).

const enc = new TextEncoder();
// Prefixo __Host-: o navegador só aceita o cookie com Secure, Path=/ e sem Domain
// (impede que um subdomínio sobrescreva a sessão).
export const COOKIE = '__Host-ampa_sessao';
const DURACAO = 60 * 60 * 12; // 12 horas

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const deHex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));
const b64u = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));

function iguais(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function pbkdf2(senha, saltHex, iteracoes) {
  const chave = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: deHex(saltHex), iterations: iteracoes },
    chave,
    256,
  );
  return hex(bits);
}

// Formato armazenado: pbkdf2$<iteracoes>$<salt hex>$<hash hex> (gerado por scripts/criar_admin.py)
export async function verificarSenha(senha, armazenado) {
  const [alg, iter, salt, hash] = (armazenado || '').split('$');
  const n = Number(iter);
  if (alg !== 'pbkdf2' || !salt || !hash || !(n > 0 && n <= 100000)) return false;
  return iguais(await pbkdf2(senha, salt, n), hash);
}

export const ITERACOES = 100000; // máximo aceito pelo PBKDF2 do Cloudflare Workers

export async function gerarHash(senha) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${ITERACOES}$${salt}$${await pbkdf2(senha, salt, ITERACOES)}`;
}

async function assinar(segredo, dados) {
  const chave = await crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', chave, enc.encode(dados))));
}

function segredo(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET não configurado (mínimo 32 caracteres).');
  }
  return env.SESSION_SECRET;
}

// "v" = pedaço do hash da senha: trocar a senha invalida as sessões antigas.
const versao = (senhaHash) => (senhaHash || '').slice(-16);

export async function cookieSessao(env, email, senhaHash) {
  const dados = { sub: email, v: versao(senhaHash), exp: Math.floor(Date.now() / 1000) + DURACAO };
  const payload = b64u(enc.encode(JSON.stringify(dados)));
  const token = `${payload}.${await assinar(segredo(env), payload)}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACAO}`;
}

export const cookieLogout = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export async function lerSessao(request, env) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [payload, assinatura] = m[1].split('.');
  if (!payload || !assinatura) return null;
  if (!iguais(await assinar(segredo(env), payload), assinatura)) return null;
  try {
    const dados = JSON.parse(deB64u(payload));
    return dados.exp > Date.now() / 1000 ? dados : null;
  } catch {
    return null;
  }
}

// Sessão assinada + admin ainda existe com o mesmo e-mail e a mesma senha.
export async function sessaoValida(request, env) {
  const s = await lerSessao(request, env);
  if (!s) return null;
  const admin = await env.DB.prepare('SELECT senha_hash FROM admins WHERE email = ?').bind(s.sub).first();
  if (!admin || !s.v || versao(admin.senha_hash) !== s.v) return null;
  return s;
}
