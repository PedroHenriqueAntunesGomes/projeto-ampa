import { montarLayout, api, config, h, alerta, dadosForm, rotulo, linkZap } from '/js/comum.js';
montarLayout();

const form = document.getElementById('form-doacao');
const ICONES = { comida: '🦴', remedio: '💊', utensilio: '🧺' };

function preencher(n) {
  form.categoria.value = n.categoria;
  form.item.value = n.item;
  document.getElementById('oferta').scrollIntoView({ behavior: 'smooth' });
  form.quantidade.focus({ preventScroll: true });
}

const alvo = document.getElementById('necessidades');
try {
  const lista = await api('/api/necessidades');
  if (!lista.length) {
    alvo.replaceChildren(h('p', { class: 'vazio', style: 'grid-column:1/-1' }, 'Aceitamos ração, remédios e utensílios. Use o formulário abaixo para avisar o que vai doar.'));
  } else {
    alvo.replaceChildren(...['comida', 'remedio', 'utensilio'].map((cat) => {
      const itens = lista.filter((n) => n.categoria === cat);
      if (!itens.length) return null;
      return h('div', { class: 'cartao' },
        h('h3', {}, `${ICONES[cat]} ${rotulo(cat)}`),
        h('ul', { class: 'categoria-lista' }, itens.map((n) => h('li', {},
          h('span', {}, n.item, ' ', h('span', { class: `etiqueta ${n.prioridade}` }, rotulo(n.prioridade))),
          h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => preencher(n) }, 'Doar')))));
    }).filter(Boolean));
  }
} catch {
  alvo.replaceChildren(h('p', { class: 'vazio' }, 'Não foi possível carregar a lista agora.'));
}

const c = await config();
const entrega = document.getElementById('entrega');
const zap = linkZap(c.whatsapp, 'Olá! Quero fazer uma doação para a AMPA.');
entrega.replaceChildren(...[
  c.endereco ? h('p', {}, h('strong', {}, 'Endereço: '), c.endereco) : null,
  c.horario ? h('p', {}, h('strong', {}, 'Horário: '), c.horario) : null,
  !c.endereco && !c.horario ? h('p', {}, 'Combine a entrega com a gente pelo WhatsApp.') : null,
  zap ? h('a', { class: 'btn btn-zap', href: zap, target: '_blank', rel: 'noopener' }, 'Falar no WhatsApp') : null,
  h('p', { class: 'sub', style: 'margin-top:16px' }, 'Remédios: confira a validade e mande na embalagem original, com a bula.'),
].filter(Boolean));

const msg = document.getElementById('msg-doacao');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    await api('/api/doacoes', { method: 'POST', body: dadosForm(form) });
    form.reset();
    alerta(msg, 'Obrigado! Recebemos seu aviso e vamos entrar em contato.');
  } catch (err) {
    alerta(msg, err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});
