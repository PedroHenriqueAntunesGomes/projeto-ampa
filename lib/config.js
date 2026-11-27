export const CHAVES_CONFIG = [
  'pix_chave',
  'pix_nome',
  'pix_cidade',
  'whatsapp',
  'email_contato',
  'instagram',
  'endereco',
  'horario',
  'link_grupo_voluntarios',
  'aviso_voluntarios',
];

// Só voluntários aprovados podem ver estas chaves.
export const CHAVES_PRIVADAS = ['link_grupo_voluntarios', 'aviso_voluntarios'];

export async function lerConfig(env) {
  const { results } = await env.DB.prepare('SELECT chave, valor FROM config').all();
  const cfg = Object.fromEntries(CHAVES_CONFIG.map((k) => [k, '']));
  for (const { chave, valor } of results) if (chave in cfg) cfg[chave] = valor;
  return cfg;
}
