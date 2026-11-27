import { montarLayout, config, h } from '/js/comum.js';
import { payloadPix } from '/js/pix.js';
montarLayout();

const caixa = document.getElementById('pix');
const c = await config();

if (!c.pix_chave) {
  caixa.replaceChildren(h('p', { class: 'alerta info' }, 'A chave PIX ainda não foi cadastrada. Fale com a AMPA pelos contatos no rodapé.'));
} else {
  const qr = h('div', { class: 'qr', 'aria-label': 'QR Code PIX' });
  const codigo = h('input', { readonly: true, 'aria-label': 'PIX copia e cola' });
  const valorInput = h('input', { type: 'number', min: '1', step: '0.01', inputmode: 'decimal', placeholder: 'Outro valor (R$)', style: 'max-width:200px' });
  const status = h('div', { 'aria-live': 'polite' });
  let valor = 0;

  const botoesValor = [0, 20, 50, 100].map((v) => h('button', {
    class: `btn btn-contorno btn-pequeno${v === 0 ? ' ativo' : ''}`, type: 'button',
    onclick: (e) => { valor = v; valorInput.value = ''; marcar(e.currentTarget); gerar(); },
  }, v ? `R$ ${v}` : 'Livre'));
  function marcar(btn) { botoesValor.forEach((b) => b.classList.toggle('ativo', b === btn)); }
  valorInput.addEventListener('input', () => { valor = Number(valorInput.value) || 0; marcar(null); gerar(); });

  function gerar() {
    const texto = payloadPix({ chave: c.pix_chave, nome: c.pix_nome, cidade: c.pix_cidade, valor });
    codigo.value = texto;
    qr.replaceChildren();
    if (window.QRCode) new QRCode(qr, { text: texto, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
    else qr.append(h('p', { class: 'vazio' }, 'Use o copia e cola ao lado.'));
  }

  async function copiar(texto, nome) {
    try {
      await navigator.clipboard.writeText(texto);
      status.replaceChildren(h('p', { class: 'alerta ok' }, `${nome} copiado! Agora é só colar no app do seu banco.`));
    } catch {
      status.replaceChildren(h('p', { class: 'alerta aviso' }, 'Não foi possível copiar automaticamente. Selecione o texto e copie.'));
    }
  }

  caixa.replaceChildren(h('div', { class: 'pix-caixa' },
    qr,
    h('div', { class: 'form' },
      h('div', {},
        h('p', { style: 'margin:0' }, 'Chave PIX'),
        h('p', { style: 'font-size:1.25rem;font-weight:800;margin:0;word-break:break-all' }, c.pix_chave),
        c.pix_nome ? h('p', { class: 'sub', style: 'margin:0' }, `Favorecido: ${c.pix_nome}`) : null),
      h('div', { class: 'botoes' }, h('button', { class: 'btn btn-secundario btn-pequeno', type: 'button', onclick: () => copiar(c.pix_chave, 'Chave PIX') }, 'Copiar chave')),
      h('fieldset', {}, h('legend', {}, 'Valor (opcional)'), h('div', { class: 'valores' }, botoesValor, valorInput)),
      h('label', {}, 'PIX copia e cola', h('div', { class: 'copiar' }, codigo,
        h('button', { class: 'btn btn-primario', type: 'button', onclick: () => copiar(codigo.value, 'Código') }, 'Copiar código'))),
      status)));

  if (window.QRCode) gerar();
  else window.addEventListener('load', gerar, { once: true });
}
