import { api, h, svg, PATA, alerta, dadosForm, rotulo } from '/js/comum.js';

// ---------- Sessão ----------
async function chamar(url, opcoes) {
  try {
    return await api(url, opcoes);
  } catch (e) {
    if (e.status === 401) location.href = '/admin/login';
    throw e;
  }
}

let meuEmail = '';
try {
  const me = await api('/api/admin/me');
  meuEmail = me.email;
  document.getElementById('quem').textContent = `Logado como ${me.email}`;
  document.getElementById('app').hidden = false;
} catch {
  location.replace('/admin/login');
  throw new Error('sem sessão');
}

document.getElementById('sair').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  location.href = '/admin/login';
});

const dataBr = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '');
const confirmar = (texto) => window.confirm(texto);
function aviso(texto) {
  const el = h('div', { class: 'alerta erro', role: 'alert', style: 'position:fixed;bottom:16px;left:16px;right:16px;z-index:50;max-width:520px;margin:auto' }, texto);
  document.body.append(el);
  setTimeout(() => el.remove(), 4000);
}
async function acao(fn) {
  try { await fn(); } catch (e) { aviso(e.message); }
}

// ---------- Abas ----------
const carregadores = {};
document.querySelectorAll('.abas button').forEach((b) => b.addEventListener('click', () => abrirAba(b.dataset.aba)));
function abrirAba(nome) {
  document.querySelectorAll('.abas button').forEach((b) => {
    b.classList.toggle('ativo', b.dataset.aba === nome);
    b.setAttribute('aria-selected', String(b.dataset.aba === nome));
  });
  document.querySelectorAll('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== nome; });
  carregadores[nome]?.();
}

function subfiltro(id, aoMudar) {
  const caixa = document.getElementById(id);
  caixa.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    caixa.querySelectorAll('button').forEach((x) => x.classList.toggle('ativo', x === b));
    aoMudar(b.dataset.f);
  });
  return () => caixa.querySelector('button.ativo')?.dataset.f ?? '';
}

function contador(id, n) {
  const el = document.getElementById(id);
  el.textContent = n;
  el.classList.toggle('oculto', !n);
}

// ---------- Animais ----------
const formAnimal = document.getElementById('form-animal');
const msgAnimal = document.getElementById('msg-animal');
const fotoAtual = document.getElementById('foto-atual');
const cancelarAnimal = document.getElementById('cancelar-animal');
let animais = [];
const filtroAnimal = subfiltro('filtro-animais', () => renderAnimais());

async function reduzirImagem(arquivo, max = 1280) {
  try {
    const bmp = await createImageBitmap(arquivo);
    const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : arquivo;
  } catch {
    return arquivo;
  }
}

function limparFormAnimal() {
  formAnimal.reset();
  formAnimal.id.value = '';
  fotoAtual.replaceChildren();
  cancelarAnimal.classList.add('oculto');
  document.getElementById('titulo-animal').textContent = 'Cadastrar animal';
}
cancelarAnimal.addEventListener('click', limparFormAnimal);

function editarAnimal(a) {
  limparFormAnimal();
  for (const k of ['id', 'nome', 'especie', 'sexo', 'porte', 'idade', 'descricao', 'status']) formAnimal[k].value = a[k] ?? '';
  formAnimal.castrado.checked = !!a.castrado;
  formAnimal.vacinado.checked = !!a.vacinado;
  if (a.foto_url) {
    fotoAtual.replaceChildren(h('div', { style: 'display:flex;gap:12px;align-items:center' },
      h('img', { src: a.foto_url, alt: '', style: 'width:80px;height:80px;object-fit:cover;border-radius:10px' }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'remover_foto', value: '1' }), 'Remover foto atual')));
  }
  document.getElementById('titulo-animal').textContent = `Editando: ${a.nome}`;
  cancelarAnimal.classList.remove('oculto');
  formAnimal.scrollIntoView({ behavior: 'smooth' });
}

formAnimal.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = formAnimal.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const fd = new FormData(formAnimal);
    const arquivo = fd.get('foto');
    if (arquivo && arquivo.size) fd.set('foto', await reduzirImagem(arquivo));
    else fd.delete('foto');
    const id = fd.get('id');
    fd.delete('id');
    await chamar(id ? `/api/admin/animais/${id}` : '/api/admin/animais', { method: id ? 'PUT' : 'POST', body: fd });
    alerta(msgAnimal, id ? 'Alterações salvas.' : 'Animal cadastrado!');
    limparFormAnimal();
    await carregarAnimais();
  } catch (err) {
    alerta(msgAnimal, err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});

function renderAnimais() {
  const f = filtroAnimal();
  const lista = animais.filter((a) => !f || a.status === f);
  const alvo = document.getElementById('lista-animais');
  if (!lista.length) return alvo.replaceChildren(h('p', { class: 'vazio' }, 'Nenhum animal aqui ainda.'));
  alvo.replaceChildren(...lista.map((a) => h('div', { class: 'item-admin' },
    a.foto_url ? h('img', { class: 'mini', src: a.foto_url, alt: '' }) : h('div', { class: 'mini sem-foto' }, svg(PATA)),
    h('div', {},
      h('h3', {}, a.nome, ' ', h('span', { class: `etiqueta ${a.status === 'disponivel' ? '' : 'laranja'}` }, rotulo(a.status))),
      h('p', {}, [rotulo(a.especie), rotulo(a.sexo), `porte ${rotulo(a.porte).toLowerCase()}`, a.idade].filter(Boolean).join(' · '))),
    h('div', { class: 'acoes' },
      h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => editarAnimal(a) }, 'Editar'),
      a.status !== 'adotado'
        ? h('button', { class: 'btn btn-secundario btn-pequeno', type: 'button', onclick: () => mudarStatusAnimal(a, 'adotado') }, 'Marcar adotado')
        : h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => mudarStatusAnimal(a, 'disponivel') }, 'Voltar p/ adoção'),
      h('button', { class: 'btn btn-perigo btn-pequeno', type: 'button', onclick: () => excluirAnimal(a) }, 'Excluir')))));
}

const mudarStatusAnimal = (a, status) => acao(async () => {
  await chamar(`/api/admin/animais/${a.id}`, { method: 'PATCH', body: { status } });
  await carregarAnimais();
});
const excluirAnimal = (a) => {
  if (!confirmar(`Excluir ${a.nome} definitivamente? A foto também será apagada. Isso não pode ser desfeito.`)) return;
  acao(async () => {
    await chamar(`/api/admin/animais/${a.id}`, { method: 'DELETE' });
    await carregarAnimais();
  });
};
async function carregarAnimais() {
  animais = await chamar('/api/admin/animais');
  renderAnimais();
}
carregadores.animais = () => acao(carregarAnimais);

// ---------- Voluntários ----------
const filtroVol = subfiltro('filtro-vol', () => acao(carregarVol));
async function carregarVol() {
  const todos = await chamar('/api/admin/voluntarios');
  contador('cont-vol', todos.filter((v) => v.status === 'pendente').length);
  const f = filtroVol();
  const lista = todos.filter((v) => !f || v.status === f);
  const alvo = document.getElementById('lista-vol');
  if (!lista.length) return alvo.replaceChildren(h('p', { class: 'vazio' }, 'Nenhum voluntário nesta lista.'));
  alvo.replaceChildren(...lista.map((v) => {
    const zap = `https://wa.me/${(() => { const d = v.telefone.replace(/\D/g, ''); return d.length <= 11 ? '55' + d : d; })()}`;
    const botoes = [];
    if (v.status !== 'aprovado') botoes.push(h('button', { class: 'btn btn-secundario btn-pequeno', type: 'button', onclick: () => statusVol(v, 'aprovado') }, 'Aprovar'));
    if (v.status !== 'recusado') botoes.push(h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => statusVol(v, 'recusado') }, v.status === 'aprovado' ? 'Revogar' : 'Recusar'));
    botoes.push(h('button', { class: 'btn btn-perigo btn-pequeno', type: 'button', onclick: () => excluirVol(v) }, 'Excluir'));
    return h('div', { class: 'item-admin sem-mini' },
      h('div', {},
        h('h3', {}, v.nome, ' ', h('span', { class: `etiqueta ${v.status === 'aprovado' ? '' : 'laranja'}` }, rotulo(v.status))),
        h('p', {}, h('a', { href: `mailto:${v.email}` }, v.email), ' · ', h('a', { href: zap, target: '_blank', rel: 'noopener' }, v.telefone), v.cidade ? ` · ${v.cidade}` : ''),
        v.disponibilidade ? h('p', {}, `Disponibilidade: ${v.disponibilidade}`) : null,
        v.interesses ? h('p', {}, `Interesses: ${v.interesses}`) : null,
        v.mensagem ? h('p', { style: 'white-space:pre-line' }, `“${v.mensagem}”`) : null,
        h('p', {}, `Cadastro em ${dataBr(v.criado_em)}${v.avaliado_em ? ` · avaliado em ${dataBr(v.avaliado_em)}` : ''}`)),
      h('div', { class: 'acoes' }, botoes));
  }));
}
const statusVol = (v, status) => acao(async () => {
  await chamar(`/api/admin/voluntarios/${v.id}`, { method: 'PATCH', body: { status } });
  await carregarVol();
});
const excluirVol = (v) => {
  if (!confirmar(`Excluir o cadastro de ${v.nome}? Isso não pode ser desfeito.`)) return;
  acao(async () => { await chamar(`/api/admin/voluntarios/${v.id}`, { method: 'DELETE' }); await carregarVol(); });
};
carregadores.voluntarios = () => acao(carregarVol);

// ---------- Ofertas de doação ----------
async function carregarOfertas() {
  const lista = await chamar('/api/admin/ofertas');
  contador('cont-of', lista.filter((o) => o.status === 'nova').length);
  const alvo = document.getElementById('lista-ofertas');
  if (!lista.length) return alvo.replaceChildren(h('p', { class: 'vazio' }, 'Nenhuma doação avisada ainda.'));
  alvo.replaceChildren(...lista.map((o) => h('div', { class: 'item-admin sem-mini', style: o.status === 'nova' ? '' : 'opacity:.7' },
    h('div', {},
      h('h3', {}, `${o.item}${o.quantidade ? ` (${o.quantidade})` : ''} `,
        h('span', { class: 'etiqueta laranja' }, rotulo(o.categoria)), ' ',
        h('span', { class: 'etiqueta' }, rotulo(o.status))),
      h('p', {}, `${o.nome} · ${o.contato} · ${rotulo(o.forma)}`),
      o.observacao ? h('p', { style: 'white-space:pre-line' }, o.observacao) : null,
      h('p', {}, dataBr(o.criado_em))),
    h('div', { class: 'acoes' },
      o.status !== 'recebida' ? h('button', { class: 'btn btn-secundario btn-pequeno', type: 'button', onclick: () => statusOferta(o, 'recebida') }, 'Recebida') : null,
      o.status === 'nova' ? h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => statusOferta(o, 'cancelada') }, 'Cancelar') : null,
      o.status !== 'nova' ? h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => statusOferta(o, 'nova') }, 'Reabrir') : null,
      h('button', { class: 'btn btn-perigo btn-pequeno', type: 'button', onclick: () => excluirOferta(o) }, 'Excluir')))));
}
const statusOferta = (o, status) => acao(async () => {
  await chamar(`/api/admin/ofertas/${o.id}`, { method: 'PATCH', body: { status } });
  await carregarOfertas();
});
const excluirOferta = (o) => {
  if (!confirmar('Excluir este aviso de doação? Isso não pode ser desfeito.')) return;
  acao(async () => { await chamar(`/api/admin/ofertas/${o.id}`, { method: 'DELETE' }); await carregarOfertas(); });
};
carregadores.ofertas = () => acao(carregarOfertas);

// ---------- Necessidades ----------
const formNec = document.getElementById('form-nec');
formNec.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await chamar('/api/admin/necessidades', { method: 'POST', body: dadosForm(formNec) });
    formNec.item.value = '';
    formNec.item.focus();
    document.getElementById('msg-nec').replaceChildren();
    await carregarNec();
  } catch (err) {
    alerta(document.getElementById('msg-nec'), err.message, 'erro');
  }
});
async function carregarNec() {
  const lista = await chamar('/api/admin/necessidades');
  const alvo = document.getElementById('lista-nec');
  if (!lista.length) return alvo.replaceChildren(h('p', { class: 'vazio' }, 'Nenhum item cadastrado.'));
  alvo.replaceChildren(...lista.map((n) => h('div', { class: 'item-admin sem-mini', style: n.ativo ? '' : 'opacity:.6' },
    h('div', {},
      h('h3', {}, n.item),
      h('p', {}, h('span', { class: 'etiqueta laranja' }, rotulo(n.categoria)), ' ', h('span', { class: `etiqueta ${n.prioridade}` }, rotulo(n.prioridade)), n.ativo ? '' : ' · escondido do site')),
    h('div', { class: 'acoes' },
      h('select', { 'aria-label': 'Prioridade', style: 'width:auto;padding:6px 10px', onchange: (e) => salvarNec(n, { prioridade: e.target.value }) },
        ['alta', 'media', 'baixa'].map((p) => h('option', { value: p, selected: n.prioridade === p }, rotulo(p)))),
      h('button', { class: 'btn btn-contorno btn-pequeno', type: 'button', onclick: () => salvarNec(n, { ativo: n.ativo ? 0 : 1 }) }, n.ativo ? 'Esconder' : 'Mostrar'),
      h('button', { class: 'btn btn-perigo btn-pequeno', type: 'button', onclick: () => excluirNec(n) }, 'Excluir')))));
}
const salvarNec = (n, mudancas) => acao(async () => {
  await chamar(`/api/admin/necessidades/${n.id}`, { method: 'PUT', body: { ...n, ...mudancas } });
  await carregarNec();
});
const excluirNec = (n) => {
  if (!confirmar(`Excluir "${n.item}"?`)) return;
  acao(async () => { await chamar(`/api/admin/necessidades/${n.id}`, { method: 'DELETE' }); await carregarNec(); });
};
carregadores.necessidades = () => acao(carregarNec);

// ---------- Configurações ----------
const formCfg = document.getElementById('form-config');
carregadores.config = () => acao(async () => {
  const cfg = await chamar('/api/admin/config');
  for (const [k, v] of Object.entries(cfg)) if (formCfg[k]) formCfg[k].value = v;
});
formCfg.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = formCfg.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    await chamar('/api/admin/config', { method: 'PUT', body: dadosForm(formCfg) });
    alerta(document.getElementById('msg-config'), 'Configurações salvas.');
  } catch (err) {
    alerta(document.getElementById('msg-config'), err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});

// ---------- Minha conta ----------
const formConta = document.getElementById('form-conta');
const msgConta = document.getElementById('msg-conta');
carregadores.conta = () => {
  formConta.reset();
  formConta.novo_email.value = meuEmail;
  msgConta.replaceChildren();
};
formConta.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = dadosForm(formConta);
  if (d.nova_senha && d.nova_senha !== d.confirmar_senha) {
    return alerta(msgConta, 'A confirmação não confere com a nova senha.', 'erro');
  }
  const btn = formConta.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const r = await api('/api/admin/conta', { method: 'PUT', body: d }); // sem chamar(): 401/403 aqui é senha errada
    meuEmail = r.email;
    document.getElementById('quem').textContent = `Logado como ${r.email}`;
    formConta.reset();
    formConta.novo_email.value = r.email;
    alerta(msgConta, 'Dados de acesso atualizados.');
  } catch (err) {
    if (err.status === 401) location.href = '/admin/login';
    alerta(msgConta, err.message, 'erro');
  } finally {
    btn.disabled = false;
  }
});

// Início: carrega animais e contadores de pendências.
abrirAba('animais');
acao(async () => {
  const [vol, of] = await Promise.all([chamar('/api/admin/voluntarios?status=pendente'), chamar('/api/admin/ofertas')]);
  contador('cont-vol', vol.length);
  contador('cont-of', of.filter((o) => o.status === 'nova').length);
});
