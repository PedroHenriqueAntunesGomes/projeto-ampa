import { api, alerta, dadosForm } from '/js/comum.js';
const form = document.getElementById('form');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = form.querySelector('button');
  btn.disabled = true;
  try {
    await api('/api/auth/login', { method: 'POST', body: dadosForm(form) });
    location.href = '/admin/';
  } catch (err) {
    alerta(document.getElementById('msg'), err.message, 'erro');
    btn.disabled = false;
  }
});
