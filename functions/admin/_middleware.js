import { sessaoValida } from '../../lib/auth.js';

// Páginas do painel: sem login, o servidor manda para a tela de login
// (o HTML do painel nem chega a ser entregue).
export async function onRequest(ctx) {
  const caminho = new URL(ctx.request.url).pathname.replace(/\.html$/, '');
  const ehLogin = caminho === '/admin/login';
  const sessao = await sessaoValida(ctx.request, ctx.env);

  if (!sessao && !ehLogin) return Response.redirect(new URL('/admin/login', ctx.request.url), 302);
  if (sessao && ehLogin) return Response.redirect(new URL('/admin/', ctx.request.url), 302);
  return ctx.next();
}
