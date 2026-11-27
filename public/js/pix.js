// Gera o "PIX copia e cola" estático (padrão BR Code do Banco Central / EMV).

const campo = (id, valor) => `${id}${String(valor.length).padStart(2, '0')}${valor}`;

// Remove acentos e caracteres fora do padrão; o BR Code aceita só ASCII simples.
const limpar = (s, max) =>
  (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .\-]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, max);

export function crc16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Telefone deve ser cadastrado como +55DDDNUMERO (com o "+"), senão é lido como CPF/CNPJ.
export function normalizarChave(chave) {
  const c = (chave || '').trim();
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(c)) return c.toLowerCase(); // e-mail
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase(); // aleatória
  const d = c.replace(/\D/g, '');
  if (c.startsWith('+')) return `+${d}`; // telefone
  return d || c; // CPF / CNPJ só números
}

export function payloadPix({ chave, nome, cidade, valor }) {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', normalizarChave(chave));
  let p = campo('00', '01')
    + campo('26', conta)
    + campo('52', '0000')
    + campo('53', '986');
  if (valor && valor > 0) p += campo('54', valor.toFixed(2));
  p += campo('58', 'BR')
    + campo('59', limpar(nome, 25) || 'AMPA')
    + campo('60', limpar(cidade, 15) || 'BRASIL')
    + campo('62', campo('05', '***'))
    + '6304';
  return p + crc16(p);
}
