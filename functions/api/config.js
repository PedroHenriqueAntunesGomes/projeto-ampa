import { json } from '../../lib/http.js';
import { lerConfig, CHAVES_PRIVADAS } from '../../lib/config.js';

// Dados públicos do site (PIX, contato, endereço). Não expõe o link do grupo de voluntários.
export async function onRequestGet({ env }) {
  const cfg = await lerConfig(env);
  for (const k of CHAVES_PRIVADAS) delete cfg[k];
  return json(cfg);
}
