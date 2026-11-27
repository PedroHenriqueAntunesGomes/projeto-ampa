// Utilitários compartilhados pelas Functions (respostas JSON e validação).

export class HttpError extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

export function json(dados, status = 200, headers = {}) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      ...headers,
    },
  });
}

export const erro = (mensagem, status = 400) => json({ erro: mensagem }, status);

export async function lerJson(request, max = 20000) {
  if (Number(request.headers.get('content-length') || 0) > max) {
    throw new HttpError('Conteúdo muito grande', 413);
  }
  const corpo = await request.text();
  if (corpo.length > max) throw new HttpError('Conteúdo muito grande', 413);
  try {
    const dados = JSON.parse(corpo);
    if (!dados || typeof dados !== 'object') throw new Error();
    return dados;
  } catch {
    throw new HttpError('Dados inválidos');
  }
}

export function texto(valor, { max = 200, obrigatorio = false, nome = 'o campo' } = {}) {
  const s = (valor ?? '').toString().trim();
  if (obrigatorio && !s) throw new HttpError(`Preencha ${nome}.`);
  if (s.length > max) throw new HttpError(`${nome} está muito longo (máx. ${max} caracteres).`);
  return s;
}

export function opcao(valor, lista, nome = 'Opção') {
  if (!lista.includes(valor)) throw new HttpError(`${nome} inválido(a).`);
  return valor;
}

export function email(valor) {
  const s = texto(valor, { max: 200, obrigatorio: true, nome: 'o e-mail' }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError('E-mail inválido.');
  return s;
}

export function telefone(valor) {
  const s = texto(valor, { max: 30, obrigatorio: true, nome: 'o telefone' });
  const digitos = s.replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 13) throw new HttpError('Telefone inválido. Use DDD + número.');
  return s;
}

export const soDigitos = (s) => (s || '').replace(/\D/g, '');

export function idParam(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError('ID inválido', 404);
  return id;
}

// Campo "armadilha" invisível nos formulários públicos: se vier preenchido, é robô.
export function checarRobo(dados) {
  if (dados && dados.site) throw new HttpError('Envio recusado.');
}
