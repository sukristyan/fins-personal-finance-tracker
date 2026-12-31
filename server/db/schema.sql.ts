const id = 'id INTEGER PRIMARY KEY'
const owner = 'user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE'

export const schema = `
CREATE TABLE IF NOT EXISTS users (
  ${id},
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS avatars (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  image BLOB NOT NULL,
  version TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  ${owner},
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS passkeys (
  credential_id TEXT PRIMARY KEY,
  ${owner},
  public_key BLOB NOT NULL,
  counter INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS session_locks (
  token_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE,
  credential_id TEXT NOT NULL REFERENCES passkeys(credential_id) ON DELETE CASCADE,
  active_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS api_tokens (
  ${id}, ${owner},
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  can_write INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);
CREATE TABLE IF NOT EXISTS wallets (
  ${id}, ${owner},
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('cash','bank','ewallet')),
  initial_balance INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, name)
);
CREATE TABLE IF NOT EXISTS categories (
  ${id}, ${owner},
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  color TEXT NOT NULL,
  UNIQUE (user_id, type, name)
);
CREATE TABLE IF NOT EXISTS recurring (
  ${id}, ${owner},
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  wallet_id INTEGER NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  note TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly','yearly')),
  anchor_day INTEGER NOT NULL,
  next_date TEXT NOT NULL,
  end_date TEXT,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS transactions (
  ${id}, ${owner},
  type TEXT NOT NULL CHECK (type IN ('income','expense','transfer')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  wallet_id INTEGER NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
  to_wallet_id INTEGER REFERENCES wallets(id) ON DELETE RESTRICT,
  category_id INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
  recurring_id INTEGER REFERENCES recurring(id) ON DELETE SET NULL,
  UNIQUE (recurring_id, date),
  CHECK ((type = 'transfer') = (to_wallet_id IS NOT NULL)),
  CHECK ((type = 'transfer') = (category_id IS NULL)),
  CHECK (to_wallet_id IS NULL OR to_wallet_id <> wallet_id)
);
CREATE INDEX IF NOT EXISTS tx_user_date ON transactions (user_id, date DESC, id DESC);
CREATE INDEX IF NOT EXISTS tx_wallet ON transactions (wallet_id);
CREATE INDEX IF NOT EXISTS tx_to_wallet ON transactions (to_wallet_id);
CREATE INDEX IF NOT EXISTS tx_category ON transactions (category_id, date);
CREATE TABLE IF NOT EXISTS budgets (
  ${id}, ${owner},
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  UNIQUE (user_id, category_id, month)
);
CREATE TABLE IF NOT EXISTS goals (
  ${id}, ${owner},
  name TEXT NOT NULL,
  target_amount INTEGER NOT NULL CHECK (target_amount > 0),
  deadline TEXT
);
CREATE TABLE IF NOT EXISTS goal_entries (
  ${id}, ${owner},
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount <> 0),
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS debts (
  ${id}, ${owner},
  kind TEXT NOT NULL CHECK (kind IN ('debt','receivable')),
  person TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  due_date TEXT,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS debt_payments (
  ${id}, ${owner},
  debt_id INTEGER NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS investments (
  ${id}, ${owner},
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  kind TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS investment_entries (
  ${id}, ${owner},
  investment_id INTEGER NOT NULL REFERENCES investments(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deposit','withdraw','value')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notify_channels (
  ${id}, ${owner},
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  secret TEXT NOT NULL,
  recipients TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS notify_rules (
  ${id}, ${owner},
  kind TEXT NOT NULL,
  days TEXT NOT NULL,
  hour INTEGER NOT NULL,
  template TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS notify_rule_channels (
  rule_id INTEGER NOT NULL REFERENCES notify_rules(id) ON DELETE CASCADE,
  channel_id INTEGER NOT NULL REFERENCES notify_channels(id) ON DELETE CASCADE,
  PRIMARY KEY (rule_id, channel_id)
);
CREATE TABLE IF NOT EXISTS notify_log (
  ${id}, ${owner},
  rule_id INTEGER NOT NULL REFERENCES notify_rules(id) ON DELETE CASCADE,
  channel_id INTEGER NOT NULL REFERENCES notify_channels(id) ON DELETE CASCADE,
  recipient TEXT NOT NULL,
  event TEXT NOT NULL,
  title TEXT NOT NULL,
  ok INTEGER NOT NULL,
  error TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  at INTEGER NOT NULL,
  UNIQUE (rule_id, channel_id, recipient, event)
);
`
