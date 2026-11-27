import { montarLayout, api, h, cartaoAnimal, abrirAnimal } from '/js/comum.js';
montarLayout();
const lista = document.getElementById('lista');
const filtros = ['especie', 'sexo', 'porte'].map((k) => [k, document.getElementById(`f-${k}`)]);
let animais = [];

function render() {
  const vis = animais.filter((a) => filtros.every(([k, el]) => !el.value || a[k] === el.value));
  lista.replaceChildren(...(vis.length
    ? vis.map((a) => cartaoAnimal(a, abrirAnimal))
    : [h('p', { class: 'vazio' }, animais.length ? 'Nenhum animal com esses filtros.' : 'No momento não há animais para adoção. Volte em breve!')]));
}
filtros.forEach(([, el]) => el.addEventListener('change', render));

try {
  animais = await api('/api/animais');
  render();
} catch {
  lista.replaceChildren(h('p', { class: 'vazio' }, 'Não foi possível carregar os animais agora.'));
}
