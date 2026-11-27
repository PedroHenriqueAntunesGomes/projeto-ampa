-- Banco de dados do site da AMPA (Cloudflare D1 / SQLite)
-- Rodar: npm run db:local   (local)   |   npm run db:remote   (produção)

CREATE TABLE IF NOT EXISTS animais (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nome        TEXT NOT NULL,
  especie     TEXT NOT NULL CHECK (especie IN ('cachorro','gato','outro')),
  sexo        TEXT NOT NULL CHECK (sexo IN ('macho','femea')),
  porte       TEXT NOT NULL CHECK (porte IN ('pequeno','medio','grande')),
  idade       TEXT NOT NULL DEFAULT '',
  descricao   TEXT NOT NULL DEFAULT '',
  castrado    INTEGER NOT NULL DEFAULT 0,
  vacinado    INTEGER NOT NULL DEFAULT 0,
  foto_key    TEXT,
  status      TEXT NOT NULL DEFAULT 'disponivel' CHECK (status IN ('disponivel','adotado','oculto')),
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS voluntarios (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  nome            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  telefone        TEXT NOT NULL,
  cidade          TEXT NOT NULL DEFAULT '',
  disponibilidade TEXT NOT NULL DEFAULT '',
  interesses      TEXT NOT NULL DEFAULT '',
  mensagem        TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','recusado')),
  criado_em       TEXT NOT NULL DEFAULT (datetime('now')),
  avaliado_em     TEXT
);

CREATE TABLE IF NOT EXISTS necessidades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  categoria   TEXT NOT NULL CHECK (categoria IN ('remedio','utensilio','comida')),
  item        TEXT NOT NULL,
  prioridade  TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('alta','media','baixa')),
  ativo       INTEGER NOT NULL DEFAULT 1,
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ofertas_doacao (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  categoria   TEXT NOT NULL CHECK (categoria IN ('remedio','utensilio','comida')),
  item        TEXT NOT NULL,
  quantidade  TEXT NOT NULL DEFAULT '',
  nome        TEXT NOT NULL,
  contato     TEXT NOT NULL,
  forma       TEXT NOT NULL CHECK (forma IN ('entrega','retirada')),
  observacao  TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'nova' CHECK (status IN ('nova','recebida','cancelada')),
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admins (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,            -- formato: pbkdf2$<iteracoes>$<salt hex>$<hash hex>
  criado_em   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Limite de tentativas (login, formulários públicos). Registros com mais de 1 dia são apagados sozinhos.
DROP TABLE IF EXISTS tentativas_login;
CREATE TABLE IF NOT EXISTS limites (
  acao    TEXT NOT NULL,
  chave   TEXT NOT NULL,
  quando  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_limites ON limites (acao, chave, quando);
CREATE INDEX IF NOT EXISTS idx_limites_quando ON limites (quando);

CREATE TABLE IF NOT EXISTS config (
  chave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO config (chave, valor) VALUES
  ('pix_chave', ''),
  ('pix_nome', 'AMPA'),
  ('pix_cidade', ''),
  ('whatsapp', ''),
  ('email_contato', ''),
  ('instagram', ''),
  ('endereco', ''),
  ('horario', ''),
  ('link_grupo_voluntarios', ''),
  ('aviso_voluntarios', 'Bem-vindo(a) ao time de voluntários da AMPA! Entre no grupo para receber as escalas e avisos.');
