// Funções compartilhadas por todas as páginas.

// Patinha com 5 dedos (mesmo desenho do favicon e do cursor).
export const PATA = `<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><ellipse cx="7" cy="34" rx="5" ry="6.5" transform="rotate(-30 7 34)"/><ellipse cx="17.5" cy="20" rx="5.5" ry="7" transform="rotate(-15 17.5 20)"/><ellipse cx="32" cy="14" rx="5.5" ry="7.5"/><ellipse cx="46.5" cy="20" rx="5.5" ry="7" transform="rotate(15 46.5 20)"/><ellipse cx="57" cy="34" rx="5" ry="6.5" transform="rotate(30 57 34)"/><path d="M32 31c-9 0-17 10-17 18 0 6 5 8 10 7 3-.6 5-2 7-2s4 1.4 7 2c5 1 10-1 10-7 0-8-8-18-17-18z"/></svg>`;

export async function api(url, opcoes = {}) {
  const o = { ...opcoes, headers: { ...(opcoes.headers || {}) }, credentials: 'same-origin' };
  if (o.body && !(o.body instanceof FormData) && typeof o.body !== 'string') {
    o.body = JSON.stringify(o.body);
    o.headers['content-type'] = 'application/json';
  }
  const r = await fetch(url, o);
  let dados = null;
  try { dados = await r.json(); } catch { /* resposta sem JSON */ }
  if (!r.ok) {
    const e = new Error((dados && dados.erro) || `Erro ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return dados;
}

// Cria elementos sem innerHTML (os textos nunca viram HTML).
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : String(f));
  }
  return el;
}

export function svg(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim(); // só para SVGs fixos deste arquivo
  return t.content.firstChild;
}

let configCache;
export const config = () => (configCache ??= api('/api/config').catch(() => ({})));

export function linkZap(numero, texto = '') {
  const d = (numero || '').replace(/\D/g, '');
  if (!d) return null;
  return `https://wa.me/${d.length <= 11 ? '55' + d : d}?text=${encodeURIComponent(texto)}`;
}

export const ROTULOS = {
  cachorro: 'Cachorro', gato: 'Gato', outro: 'Outro',
  macho: 'Macho', femea: 'Fêmea',
  pequeno: 'Pequeno', medio: 'Médio', grande: 'Grande',
  remedio: 'Remédios', utensilio: 'Utensílios', comida: 'Comida',
  alta: 'Urgente', media: 'Precisamos', baixa: 'Bem-vindo',
  entrega: 'Vai entregar', retirada: 'Precisa retirar',
  disponivel: 'Disponível', adotado: 'Adotado', oculto: 'Oculto',
  pendente: 'Pendente', aprovado: 'Aprovado', recusado: 'Recusado',
  nova: 'Nova', recebida: 'Recebida', cancelada: 'Cancelada',
};
export const rotulo = (k) => ROTULOS[k] || k;

export function alerta(alvo, texto, tipo = 'ok') {
  alvo.replaceChildren(h('div', { class: `alerta ${tipo}`, role: tipo === 'erro' ? 'alert' : 'status' }, texto));
}

export function dadosForm(form) {
  const fd = new FormData(form);
  const o = {};
  for (const [k, v] of fd.entries()) {
    if (k in o) o[k] = [].concat(o[k], v);
    else o[k] = v;
  }
  return o;
}

const PAGINAS = [
  ['/', 'Início'],
  ['/adocao', 'Adote'],
  ['/doacoes', 'Doações'],
  ['/pix', 'Doe via PIX'],
  ['/voluntario', 'Seja voluntário'],
];

export function montarLayout() {
  document.body.classList.add('cursor-pata');
  const atual = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
  const menu = h('ul', { class: 'menu', id: 'menu' },
    PAGINAS.map(([href, nome]) => h('li', {}, h('a', { href, class: atual === href ? 'ativo' : null }, nome))));
  const botao = h('button', { class: 'menu-botao', 'aria-label': 'Abrir menu', 'aria-expanded': 'false', 'aria-controls': 'menu' },
    svg('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'));
  botao.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    botao.setAttribute('aria-expanded', String(aberto));
  });
  const topo = h('header', { class: 'topo' },
    h('div', { class: 'container' },
      h('a', { href: '/', class: 'logo' }, svg(PATA), 'AMPA'),
      h('nav', { 'aria-label': 'Principal' }, botao, menu)));
  document.body.prepend(topo);

  const contato = h('div', {}, h('h3', {}, 'Contato'));
  const visita = h('div', {}, h('h3', {}, 'Visite a gente'));
  const rodape = h('footer', { class: 'rodape' },
    h('div', { class: 'container' },
      h('div', {}, h('h3', {}, 'AMPA'), h('p', {}, 'Resgatamos, cuidamos e encontramos lares cheios de amor para animais abandonados.')),
      contato, visita,
      h('p', { class: 'copy' }, `© ${new Date().getFullYear()} AMPA · Feito com carinho pelos animais. · `,
        h('a', { href: '/admin/login' }, 'Área do admin'))));
  document.body.append(rodape);

  config().then((c) => {
    const zap = linkZap(c.whatsapp, 'Olá, AMPA!');
    if (zap) contato.append(h('p', {}, h('a', { href: zap, target: '_blank', rel: 'noopener' }, `WhatsApp: ${c.whatsapp}`)));
    if (c.email_contato) contato.append(h('p', {}, h('a', { href: `mailto:${c.email_contato}` }, c.email_contato)));
    if (c.instagram) {
      const user = c.instagram.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '');
      contato.append(h('p', {}, h('a', { href: `https://instagram.com/${encodeURIComponent(user)}`, target: '_blank', rel: 'noopener' }, `Instagram: @${user}`)));
    }
    if (contato.children.length === 1) contato.append(h('p', {}, 'Em breve.'));
    if (c.endereco) visita.append(h('p', {}, c.endereco));
    if (c.horario) visita.append(h('p', {}, c.horario));
    if (visita.children.length === 1) visita.remove();
  });
}

export function cartaoAnimal(a, aoClicar) {
  const foto = a.foto_url
    ? h('img', { class: 'animal-foto', src: a.foto_url, alt: `Foto de ${a.nome}`, loading: 'lazy' })
    : h('div', { class: 'sem-foto' }, svg(PATA));
  return h('button', { class: 'animal', type: 'button', onclick: () => aoClicar(a) },
    foto,
    h('div', { class: 'animal-corpo' },
      h('h3', {}, a.nome),
      h('div', { class: 'etiquetas' },
        h('span', { class: 'etiqueta laranja' }, rotulo(a.especie)),
        h('span', { class: 'etiqueta' }, rotulo(a.sexo)),
        h('span', { class: 'etiqueta' }, `Porte ${rotulo(a.porte).toLowerCase()}`),
        a.idade ? h('span', { class: 'etiqueta' }, a.idade) : null)));
}

export async function abrirAnimal(a) {
  const c = await config();
  const zap = linkZap(c.whatsapp, `Olá! Vi o(a) ${a.nome} no site da AMPA e tenho interesse em adotar.`);
  const dialogo = h('dialog', { 'aria-label': a.nome },
    h('button', { class: 'modal-fechar', 'aria-label': 'Fechar', onclick: () => dialogo.close() }, '×'),
    a.foto_url ? h('img', { class: 'modal-foto', src: a.foto_url, alt: `Foto de ${a.nome}` }) : h('div', { class: 'sem-foto' }, svg(PATA)),
    h('div', { class: 'modal-corpo' },
      h('h2', {}, a.nome),
      h('div', { class: 'etiquetas', style: 'margin-bottom:16px' },
        h('span', { class: 'etiqueta laranja' }, rotulo(a.especie)),
        h('span', { class: 'etiqueta' }, rotulo(a.sexo)),
        h('span', { class: 'etiqueta' }, `Porte ${rotulo(a.porte).toLowerCase()}`),
        a.idade ? h('span', { class: 'etiqueta' }, a.idade) : null,
        a.castrado ? h('span', { class: 'etiqueta' }, a.sexo === 'femea' ? 'Castrada' : 'Castrado') : null,
        a.vacinado ? h('span', { class: 'etiqueta' }, a.sexo === 'femea' ? 'Vacinada' : 'Vacinado') : null),
      a.descricao ? h('p', { style: 'white-space:pre-line' }, a.descricao) : null,
      zap
        ? h('a', { class: 'btn btn-zap', href: zap, target: '_blank', rel: 'noopener' }, 'Quero adotar pelo WhatsApp')
        : h('p', { class: 'alerta info' }, 'Entre em contato com a AMPA para adotar.')));
  dialogo.addEventListener('close', () => dialogo.remove());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  document.body.append(dialogo);
  dialogo.showModal();
}
