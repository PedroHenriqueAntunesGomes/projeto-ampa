import { montarLayout, api, h, svg, PATA, cartaoAnimal, abrirAnimal } from '/js/comum.js';
montarLayout();
document.getElementById('hero-pata').replaceWith(svg(PATA));
const alvo = document.getElementById('destaques');
try {
  const animais = await api('/api/animais');
  if (!animais.length) alvo.replaceWith(h('p', { class: 'vazio' }, 'Em breve novos amigos por aqui.'));
  else alvo.append(...animais.slice(0, 3).map((a) => cartaoAnimal(a, abrirAnimal)));
} catch {
  alvo.replaceWith(h('p', { class: 'vazio' }, 'Não foi possível carregar os animais agora.'));
}
