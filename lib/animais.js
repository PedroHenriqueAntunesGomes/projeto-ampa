import { HttpError, texto, opcao } from './http.js';

export const ESPECIES = ['cachorro', 'gato', 'outro'];
export const SEXOS = ['macho', 'femea'];
export const PORTES = ['pequeno', 'medio', 'grande'];
export const STATUS = ['disponivel', 'adotado', 'oculto'];

const TIPOS_FOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const MAX_FOTO = 5 * 1024 * 1024;

const ascii = (b, ini, fim) => String.fromCharCode(...b.slice(ini, fim));
const ASSINATURAS = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b[0] === 0x89 && ascii(b, 1, 4) === 'PNG',
  webp: (b) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP',
};

export function comFoto(a) {
  return { ...a, foto_url: a.foto_key ? `/api/fotos/${a.foto_key}` : null };
}

export function validarAnimal(form) {
  const marcado = (k) => (['1', 'true', 'on'].includes(String(form.get(k))) ? 1 : 0);
  return {
    nome: texto(form.get('nome'), { max: 60, obrigatorio: true, nome: 'o nome' }),
    especie: opcao(form.get('especie'), ESPECIES, 'Espécie'),
    sexo: opcao(form.get('sexo'), SEXOS, 'Sexo'),
    porte: opcao(form.get('porte'), PORTES, 'Porte'),
    idade: texto(form.get('idade'), { max: 40, nome: 'a idade' }),
    descricao: texto(form.get('descricao'), { max: 2000, nome: 'a descrição' }),
    castrado: marcado('castrado'),
    vacinado: marcado('vacinado'),
    status: opcao(form.get('status') || 'disponivel', STATUS, 'Status'),
  };
}

export function arquivoEnviado(form) {
  const f = form.get('foto');
  return f && typeof f !== 'string' && f.size > 0 ? f : null;
}

export async function salvarFoto(env, arquivo) {
  const ext = TIPOS_FOTO[arquivo.type];
  if (!ext) throw new HttpError('A foto precisa ser JPG, PNG ou WEBP.');
  if (arquivo.size > MAX_FOTO) throw new HttpError('A foto pode ter no máximo 5 MB.', 413);
  // Confere os primeiros bytes: o tipo informado pelo navegador pode ser falsificado.
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!ASSINATURAS[ext](bytes)) throw new HttpError('O arquivo enviado não é uma imagem válida.');
  const chave = `${crypto.randomUUID()}.${ext}`;
  await env.FOTOS.put(chave, bytes, { httpMetadata: { contentType: arquivo.type } });
  return chave;
}

export async function apagarFoto(env, chave) {
  if (chave) await env.FOTOS.delete(chave);
}

export async function lerFormulario(request) {
  if (Number(request.headers.get('content-length') || 0) > MAX_FOTO + 100000) {
    throw new HttpError('Envio muito grande (foto até 5 MB).', 413);
  }
  try {
    return await request.formData();
  } catch {
    throw new HttpError('Formulário inválido.');
  }
}
