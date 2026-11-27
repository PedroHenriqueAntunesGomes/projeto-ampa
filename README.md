# Site AMPA

Site da AMPA com:

- **Adote**: animais cadastrados pelo admin, com foto, filtros e botão "Quero adotar" pelo WhatsApp.
- **Doe via PIX**: chave PIX, QR Code e "copia e cola" gerados no navegador (sem taxas e sem gateway).
- **Doações**: lista do que a AMPA precisa (comida, remédios, utensílios) e formulário para o doador avisar o que vai doar.
- **Seja voluntário**: cadastro público que fica **pendente** até o admin aprovar. Só voluntários aprovados recebem o link do grupo e o aviso.
- **Painel admin** (`/admin`): animais, voluntários, doações recebidas, lista de necessidades e configurações (PIX, contatos, endereço, link do grupo).

Tudo roda no plano **grátis** da Cloudflare: Pages (site) + Functions (API) + D1 (banco) + R2 (fotos).

## Estrutura

```
public/            páginas (HTML/CSS/JS puro)
  admin/           login e painel
  js/comum.js      layout, helpers e cartões de animais
  js/pix.js        gerador do PIX copia e cola (BR Code + CRC16)
  js/admin.js      painel
functions/api/     API (Cloudflare Pages Functions)
  admin/           rotas protegidas por login (_middleware.js)
lib/               código compartilhado da API (validação, senha, sessão)
schema.sql         tabelas do banco
scripts/criar_admin.py   gera o SQL para criar/trocar a senha do admin
```

## Rodar no computador

Pré-requisitos: Node.js 20+ e Python 3. Neste computador o Node está em `C:\Users\usuario\nodejs`; se o terminal não achar `npm`, rode antes:

```powershell
$env:Path = "$env:USERPROFILE\nodejs;" + $env:Path
```

```powershell
npm install
```

```powershell
Copy-Item .dev.vars.example .dev.vars
```

Edite `.dev.vars` e coloque um `SESSION_SECRET` aleatório com pelo menos 32 caracteres.

```powershell
npm run db:local
```

```powershell
python scripts/criar_admin.py
```

```powershell
npm run admin:local
```

```powershell
npm run dev
```

Abra http://localhost:8788 (site) e http://localhost:8788/admin (painel).

## Colocar no ar pelo GitHub (recomendado; funciona atrás de firewall)

O arquivo `.github/workflows/publicar.yml` publica o site sozinho a cada envio para a branch `main`. Ele cria o banco D1 e o bucket R2 se não existirem, aplica o `schema.sql`, gera o `SESSION_SECRET` na primeira vez e publica. Tudo roda nos servidores do GitHub.

1. Na Cloudflare: crie a conta, ative o R2 e crie um **API Token** com as permissões de conta *Cloudflare Pages: Edit*, *D1: Edit*, *Workers R2 Storage: Edit* e *Account Settings: Read*.
2. No GitHub, em **Settings → Secrets and variables → Actions**, crie os segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
3. Envie o código (`git push`). A aba **Actions** mostra a publicação e o endereço `*.pages.dev`.
4. Admin: rode `python scripts/criar_admin.py`, copie o conteúdo de `scripts/admin.sql` para o segredo `ADMIN_SQL` e rode o workflow manualmente (**Actions → Publicar na Cloudflare → Run workflow**) marcando *Criar ou atualizar o admin*.

Para atualizar o site depois: `git add -A`, `git commit -m "mensagem"` e `git push`.

## Colocar no ar direto do computador (Cloudflare, grátis)

1. Crie uma conta em https://dash.cloudflare.com e faça login no terminal:
   ```powershell
   npx wrangler login
   ```
2. Crie o banco e copie o `database_id` que aparecer para o `wrangler.toml`:
   ```powershell
   npx wrangler d1 create ampa-db
   ```
3. Crie o bucket das fotos. O R2 pede um cartão cadastrado na conta, mas os primeiros 10 GB são grátis:
   ```powershell
   npx wrangler r2 bucket create ampa-fotos
   ```
4. Crie as tabelas e o admin no banco de produção:
   ```powershell
   npm run db:remote
   ```
   ```powershell
   python scripts/criar_admin.py
   ```
   ```powershell
   npm run admin:remote
   ```
5. Publique o site (na primeira vez ele pergunta o nome do projeto: use `ampa`):
   ```powershell
   npm run deploy
   ```
6. Configure o segredo da sessão (uma frase aleatória com 32+ caracteres) e publique de novo:
   ```powershell
   npx wrangler pages secret put SESSION_SECRET
   ```
   ```powershell
   npm run deploy
   ```

O site fica em `https://ampa.pages.dev` (ou parecido). Depois entre em `/admin` → **Configurações** e preencha a chave PIX, o WhatsApp, o endereço e o link do grupo de voluntários.

### Domínio próprio (opcional)

A Cloudflare não dá domínio de graça. Compre um (ex.: `ampa.org.br` no registro.br) e, no painel da Cloudflare, vá em **Workers & Pages → ampa → Custom domains** para apontar o domínio.

## Dicas para o cuidador do site

- **Chave PIX de telefone** deve ser cadastrada como `+5511999999999`. CPF/CNPJ pode ir com ou sem pontos.
- Teste o QR Code com o app do banco antes de divulgar.
- Animal adotado: clique em **Marcar adotado** (ele some do site, mas continua no painel).
- Voluntário: **Aprovar** libera o link do grupo quando ele consultar o status na aba "Seja voluntário". **Revogar** tira o acesso.
- O acesso ao painel fica no rodapé do site ("Área do admin") ou direto em `/admin/login`.
- **Trocar e-mail de login ou senha:** no painel, aba **Minha conta** (pede a senha atual). Trocar a senha desconecta os outros aparelhos.
- **Esqueceu a senha?** O responsável técnico roda `python scripts/criar_admin.py` com o mesmo e-mail e depois `npm run admin:remote`.

## Segurança

Relatório completo da validação, com testes e recomendações para publicar: [SEGURANCA.md](SEGURANCA.md).

- Senhas com PBKDF2-SHA256 (100 mil iterações); sessão em cookie `HttpOnly`, `Secure`, `SameSite=Strict`, assinado com HMAC e válido por 12h.
- Login bloqueia por 15 minutos depois de 10 tentativas erradas do mesmo IP (ou 20 na mesma conta).
- Scripts só em arquivos `.js` (nada inline), por causa da Content-Security-Policy em `public/_headers`. Ao criar uma página nova, coloque o script em `public/js/paginas/`.
- O servidor só entrega as páginas `/admin/*` e as rotas `/api/admin/*` para quem está logado; sem login, redireciona para `/admin/login`.
- A sessão guarda uma marca da senha: ao trocar a senha, as sessões antigas deixam de valer. Os formulários públicos têm validação, limite de tamanho e um campo invisível contra robôs.
- A consulta de status do voluntário pede e-mail **e** telefone, e só devolve o primeiro nome e o status.
