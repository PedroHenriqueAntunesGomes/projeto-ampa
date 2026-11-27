# Relatório de segurança: site AMPA

Data da validação: 27/11/2026. Ambiente: teste local (`wrangler pages dev`, D1 e R2 simulados).

## Resumo

O site foi revisado e testado contra os ataques mais comuns em sites (lista OWASP Top 10). Nenhuma falha ficou aberta nos testes. `npm audit`: 0 vulnerabilidades.

## Proteções e testes

| Ataque | Proteção no site | Teste feito | Resultado |
|---|---|---|---|
| **SQL Injection** (roubar/apagar o banco) | Toda consulta usa parâmetros (`bind`), nunca texto montado | `' OR '1'='1` no login, no status do voluntário, no filtro e no ID | Bloqueado (401/400/404) |
| **XSS** (injetar código na página) | Textos sempre inseridos como texto (`textContent`), nunca como HTML. CSP proíbe scripts inline e de outros sites | `<img onerror>` e `<script>` no cadastro de voluntário e na doação, abertos no painel | Aparece como texto, nada executa |
| **CSRF** (outro site agindo em nome do admin) | Cookie `SameSite=Strict` + recusa de envios com `Origin`/`Sec-Fetch-Site` de outro site | POST/DELETE com Origin falsa, `null` e `cross-site` | Bloqueado (403) |
| **Força bruta no login** | 10 erros por IP e 20 por conta a cada 15 min; mesmo tempo de resposta com ou sem conta | 12 senhas erradas seguidas | Bloqueado na 11ª (429), inclusive a senha certa |
| **Senha fraca/vazada do banco** | PBKDF2-SHA256 com 100 mil iterações e salt aleatório | Revisão de código | OK |
| **Roubo/falsificação de sessão** | Cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`, assinado (HMAC), expira em 12h; trocar a senha derruba as outras sessões | Cookie forjado, cookie com nome antigo, sessão após troca de senha | Recusados (401 / volta para login) |
| **Acesso ao painel sem login** | Servidor redireciona `/admin/*` e recusa `/api/admin/*` | Acesso direto a `/admin/`, `/admin/index.html` e à API | Redireciona para login / 401 |
| **Upload malicioso** | Só JPG/PNG/WEBP até 5 MB, conferindo os bytes reais do arquivo; nome aleatório | Arquivo PHP disfarçado de `.jpg`, SVG com script | Recusados (400) |
| **Path traversal** (ler arquivos do servidor) | Nome da foto validado (UUID + extensão) | `../../wrangler.toml` | 404 |
| **Spam / robôs nos formulários** | Campo invisível (honeypot) + limites: 5 cadastros/h, 10 doações/h, 10 consultas de status/15 min por IP | Envios repetidos | Bloqueado (429) |
| **Envio gigante (DoS)** | Limite de tamanho do corpo e de cada campo | Corpo de 50 KB, campo de 500 caracteres | 413 / 400 |
| **Clickjacking** (site dentro de iframe) | `X-Frame-Options: DENY` + `frame-ancestors 'none'` | Tentativa de iframe | Bloqueado pelo navegador |
| **CDN adulterada** | Biblioteca do QR Code com hash de integridade (SRI) | QR gerado normalmente | OK |
| **Dados expostos** | Link do grupo só para voluntário aprovado; status pede e-mail **e** telefone e só devolve o 1º nome; erros sem detalhes internos | Revisão + testes | OK |
| **Link malicioso no painel** | Link do grupo precisa começar com `https://` | `javascript:alert(1)` | Recusado (400) |

Cabeçalhos ativos em todas as páginas: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. O painel tem `noindex` e `no-store`, e `robots.txt` esconde `/admin` e `/api` dos buscadores.

## O que fazer ao publicar (fora do código)

1. **Senha forte do admin** (12+ caracteres) e **verificação em 2 etapas na conta da Cloudflare**: quem entra na conta da Cloudflare controla o site inteiro.
2. `SESSION_SECRET` aleatório e longo (`npx wrangler pages secret put SESSION_SECRET`), nunca o do exemplo.
3. No painel da Cloudflare (grátis): **Security → Bots → Bot Fight Mode** ligado e **Security → WAF**, com as regras gerenciadas gratuitas ligadas.
4. **Backup:** o D1 guarda o histórico (Time Travel) e permite voltar o banco a um ponto anterior. Exportar de vez em quando: `npx wrangler d1 export ampa-db --remote --output backup.sql`.
5. **LGPD:** o cadastro de voluntários guarda nome, e-mail e telefone. Vale colocar um aviso de privacidade no formulário e excluir no painel os cadastros que não forem mais usados.

## Riscos residuais (baixos, aceitos)

- O cadastro de voluntário avisa quando o e-mail já existe (mostra que a pessoa já se cadastrou). Mitigado pelo limite de 5 tentativas por hora.
- Sair do painel apaga o cookie daquele navegador, mas um cookie roubado continuaria valendo até expirar (12h). Para derrubar todas as sessões na hora, basta trocar a senha.
- O código do painel (`/js/admin.js`) é público, como em qualquer site, mas não contém dados nem senhas: tudo depende do login no servidor.
- Se aparecer spam mesmo com o honeypot, dá para adicionar o **Cloudflare Turnstile** (CAPTCHA gratuito e invisível) nos formulários.

## Como repetir os testes

Com o site rodando (`npm run dev`), os testes acima podem ser refeitos pelo navegador (DevTools → Console) ou com `curl`. Depois, para limpar os bloqueios do banco local:

```powershell
npx wrangler d1 execute ampa-db --local --command "DELETE FROM limites"
```
