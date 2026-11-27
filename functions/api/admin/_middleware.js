import { erro } from '../../../lib/http.js';
import { sessaoValida } from '../../../lib/auth.js';

// Tudo em /api/admin/* exige login de admin.
export async function onRequest(ctx) {
  const sessao = await sessaoValida(ctx.request, ctx.env);
  if (!sessao) return erro('Não autorizado. Faça login.', 401);
  ctx.data.admin = sessao.sub;
  return ctx.next();
}
