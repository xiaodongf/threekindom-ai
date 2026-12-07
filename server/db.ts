import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

let defaultDb: Database.Database | null = null;

export function resolveDatabasePath(customPath?: string): string {
  if (customPath) return customPath;
  const explicitPath = process.env.DB_PATH?.trim();
  if (explicitPath) return explicitPath;
  const railwayVolume = process.env.RAILWAY_VOLUME_MOUNT_PATH?.trim();
  if (railwayVolume) return path.join(railwayVolume, 'threekindoms.db');
  return path.resolve(process.cwd(), 'data/threekindoms.db');
}

export function openDatabase(customPath?: string): Database.Database {
  const resolvedPath = resolveDatabasePath(customPath);

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  if (resolvedPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
  }
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT COLLATE NOCASE,
      display_name TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT 'male',
      password_hash TEXT,
      is_guest INTEGER NOT NULL DEFAULT 1,
      prefs_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username
      ON users(username COLLATE NOCASE)
      WHERE username IS NOT NULL;

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS solo_saves (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slot_id TEXT NOT NULL,
      label TEXT NOT NULL,
      summary_json TEXT NOT NULL,
      envelope_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, slot_id)
    );

    CREATE TABLE IF NOT EXISTS mp_rooms (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      host_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'lobby',
      scenario_id TEXT NOT NULL DEFAULT 'grand_214',
      turn_timer_seconds INTEGER,
      turn_started_at TEXT,
      active_faction TEXT NOT NULL DEFAULT 'wei',
      state_version INTEGER NOT NULL DEFAULT 0,
      summary_json TEXT NOT NULL DEFAULT '{}',
      state_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mp_room_players (
      room_id TEXT NOT NULL REFERENCES mp_rooms(id) ON DELETE CASCADE,
      faction TEXT NOT NULL,
      seat_type TEXT NOT NULL DEFAULT 'human',
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      player_name TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT 'male',
      loadout_tech TEXT,
      last_seen_at TEXT,
      PRIMARY KEY (room_id, faction)
    );

    CREATE INDEX IF NOT EXISTS idx_mp_room_players_user ON mp_room_players(user_id);
  `);

  // Idempotent column migrations for pre-existing SQLite volumes (e.g., Railway persistent DBs)
  const ensureColumn = (table: string, column: string, ddl: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
    }
  };
  ensureColumn('mp_rooms', 'scenario_id', `scenario_id TEXT NOT NULL DEFAULT 'grand_214'`);
  ensureColumn('mp_rooms', 'turn_timer_seconds', `turn_timer_seconds INTEGER`);
  ensureColumn('mp_rooms', 'turn_started_at', `turn_started_at TEXT`);
  ensureColumn('mp_room_players', 'loadout_tech', `loadout_tech TEXT`);

  return db;
}

export function getDefaultDb(): Database.Database {
  if (!defaultDb) {
    defaultDb = openDatabase();
  }
  return defaultDb;
}

export function closeDefaultDb(): void {
  if (defaultDb) {
    try {
      defaultDb.close();
    } finally {
      defaultDb = null;
    }
  }
}
