import { montarLayout, api, h, alerta, dadosForm } from '/js/comum.js';
montarLayout();

const fCad = document.getElementById('form-cadastro');
const mCad = document.getElementById('msg-cadastro');
fCad.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = fCad.querySelector('button');
  btn.disabled = true;
  try {
    await api('/api/voluntarios', { method: 'POST', body: dadosForm(fCad) });
    fCad.reset();
    alerta(mCad, 'Cadastro enviado! Assim que a equipe aprovar, consulte aqui ao lado para receber o acesso ao grupo.');
  } catch (err) {
    alerta(mCad, err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});

const fSt = document.getElementById('form-status');
const mSt = document.getElementById('msg-status');
fSt.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = fSt.querySelector('button');
  btn.disabled = true;
  try {
    const r = await api('/api/voluntarios/status', { method: 'POST', body: dadosForm(fSt) });
    if (r.status === 'aprovado') {
      mSt.replaceChildren(h('div', { class: 'alerta ok' },
        h('p', {}, `Oi, ${r.nome}! Seu cadastro foi aprovado. 🎉`),
        r.aviso ? h('p', { style: 'white-space:pre-line;font-weight:400' }, r.aviso) : null,
        r.grupo ? h('a', { class: 'btn btn-zap', href: r.grupo, target: '_blank', rel: 'noopener' }, 'Entrar no grupo de voluntários') : null));
    } else if (r.status === 'pendente') {
      alerta(mSt, `Oi, ${r.nome}! Seu cadastro está em análise. Volte em breve.`, 'aviso');
    } else {
      alerta(mSt, `Oi, ${r.nome}. No momento não conseguimos aprovar seu cadastro. Fale com a AMPA para saber mais.`, 'info');
    }
  } catch (err) {
    alerta(mSt, err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});
