import { HttpError, erro } from '../../lib/http.js';

const METODOS_SEGUROS = ['GET', 'HEAD', 'OPTIONS'];

// Bloqueia envios (POST/PUT/PATCH/DELETE) feitos a partir de outros sites (CSRF).
function origemPermitida(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origem = request.headers.get('origin');
  if (!origem) return true; // clientes sem navegador não mandam Origin nem têm o cookie do admin
  try {
    return new URL(origem).host === new URL(request.url).host;
  } catch {
    return false; // "null" ou origem inválida
  }
}

// Converte erros de validação em respostas JSON amigáveis.
export async function onRequest({ request, next }) {
  if (!METODOS_SEGUROS.includes(request.method) && !origemPermitida(request)) {
    return erro('Origem não permitida.', 403);
  }
  try {
    return await next();
  } catch (e) {
    if (e instanceof HttpError) return erro(e.message, e.status);
    console.error(e);
    return erro('Erro interno. Tente novamente.', 500);
  }
}
