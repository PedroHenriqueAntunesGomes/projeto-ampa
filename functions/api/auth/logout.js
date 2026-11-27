import { json } from '../../../lib/http.js';
import { cookieLogout } from '../../../lib/auth.js';

export async function onRequestPost() {
  return json({ ok: true }, 200, { 'set-cookie': cookieLogout() });
}
