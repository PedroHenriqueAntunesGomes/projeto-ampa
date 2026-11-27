import { json, lerJson, texto, HttpError } from '../../../lib/http.js';
import { lerConfig, CHAVES_CONFIG } from '../../../lib/config.js';

export async function onRequestGet({ env }) {
  return json(await lerConfig(env));
}

export async function onRequestPut({ request, env }) {
  const d = await lerJson(request);
  const stmts = [];
  for (const chave of CHAVES_CONFIG) {
    if (!(chave in d)) continue;
    const valor = texto(d[chave], { max: chave === 'aviso_voluntarios' ? 1000 : 300, nome: chave });
    if (chave === 'link_grupo_voluntarios' && valor && !/^https?:\/\//.test(valor)) {
      throw new HttpError('O link do grupo precisa começar com https://');
    }
    stmts.push(
      env.DB.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor')
        .bind(chave, valor),
    );
  }
  if (stmts.length) await env.DB.batch(stmts);
  return json(await lerConfig(env));
}
