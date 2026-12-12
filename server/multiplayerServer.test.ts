import express from 'express';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createNewGame,
  factionHasTech,
  performDevelopCity,
  performResearchTech,
} from '../src/game/engine.js';
import { buildSaveEnvelope, type SaveEnvelopeV1 } from '../src/game/saveSystem.js';
import type { GameState } from '../src/game/types.js';
import { createApiRouter } from './api.js';
import { openDatabase, resolveDatabasePath } from './db.js';
import type { MultiplayerRoomSummary } from './rooms.js';

describe('Network Multi-User SQLite Server (Auth, Solo Cloud Saves & Shared Rooms)', () => {
  let db: ReturnType<typeof openDatabase>;
  let server: Server;
  let baseUrl = '';

  beforeEach(async () => {
    db = openDatabase(':memory:');
    const app = express();
    app.use(express.json({ limit: '2mb' }));
    app.use('/api', createApiRouter(db));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  });

  async function api<T>(
    path: string,
    opts?: { method?: string; token?: string; body?: unknown }
  ): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = {};
    if (opts?.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts?.token) headers.Authorization = `Bearer ${opts.token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method: opts?.method ?? 'GET',
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const data = (await res.json()) as T;
    return { status: res.status, data };
  }

  it('upgrades a guest session in-place on registration, preserving solo saves and isolating users', async () => {
    // 1. Player A starts as an instant guest
    const guestRes = await api<{
      user: { id: string; isGuest: boolean };
      sessionToken: string;
    }>('/api/auth/me?autoGuest=1');
    expect(guestRes.status).toBe(200);
    expect(guestRes.data.user.isGuest).toBe(true);
    const tokenA = guestRes.data.sessionToken;
    const guestIdA = guestRes.data.user.id;

    // 2. Guest saves a Shu campaign into slot-1
    let shuState = createNewGame('shu');
    shuState = performDevelopCity(shuState, 'shu', 'chengdu', true);
    const env = buildSaveEnvelope(
      'slot-1',
      shuState,
      { selectedCityId: 'chengdu', activeTab: 'city', sheetOpen: true },
      { label: 'Chengdu Boom' }
    );
    const putRes = await api<{ summary: { label: string } }>('/api/saves/slot-1', {
      method: 'PUT',
      token: tokenA,
      body: env,
    });
    expect(putRes.status).toBe(200);

    // 3. Guest claims username @kongming — user ID and all saves stay intact!
    const regA = await api<{
      user: { id: string; username: string; isGuest: boolean };
      upgradedFromGuest: boolean;
    }>('/api/auth/register', {
      method: 'POST',
      token: tokenA,
      body: { username: 'kongming', password: 'pin1234', displayName: 'Zhuge Kongming' },
    });
    expect(regA.status).toBe(200);
    expect(regA.data.upgradedFromGuest).toBe(true);
    expect(regA.data.user.id).toBe(guestIdA);
    expect(regA.data.user.isGuest).toBe(false);

    // Verify apiKey is never persisted on PATCH /api/auth/prefs
    const prefRes = await api<{ user: { prefs: { aiConfig?: Record<string, unknown> } } }>(
      '/api/auth/prefs',
      {
        method: 'PATCH',
        token: tokenA,
        body: {
          lang: 'zh',
          aiConfig: { provider: 'gemini', model: 'gemini-4-hydrogen', apiKey: 'AIza-SECRET' },
        },
      }
    );
    expect(prefRes.status).toBe(200);
    expect(prefRes.data.user.prefs.aiConfig?.apiKey).toBeUndefined();

    // 4. Player B registers independently — cannot see Player A's saves
    const regB = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'simayi', password: 'wei9999', displayName: 'Sima Zhongda' },
    });
    expect(regB.status).toBe(200);
    const tokenB = regB.data.sessionToken;

    const listB = await api<{ saves: unknown[] }>('/api/saves', { token: tokenB });
    expect(listB.data.saves).toHaveLength(0);

    const readByB = await api('/api/saves/slot-1', { token: tokenB });
    expect(readByB.status).toBe(404);

    // 5. Player A logs in from a brand-new device/browser and resumes slot-1!
    const loginA = await api<{ sessionToken: string }>('/api/auth/login', {
      method: 'POST',
      body: { username: 'kongming', password: 'pin1234' },
    });
    expect(loginA.status).toBe(200);

    const loadedA = await api<{ save: SaveEnvelopeV1 }>('/api/saves/slot-1', {
      token: loginA.data.sessionToken,
    });
    expect(loadedA.status).toBe(200);
    expect(loadedA.data.save.label).toBe('Chengdu Boom');
    expect(loadedA.data.save.state.cities.chengdu.farming).toBeGreaterThan(2);
  });

  it('runs a persistent 2-human + 1-AI shared multiplayer campaign across turns and season rollover', async () => {
    const regShu = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'liubei', password: 'shu214', displayName: 'Liu Xuande' },
    });
    const regWei = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'caocao', password: 'wei214', displayName: 'Cao Mengde' },
    });
    const shuToken = regShu.data.sessionToken;
    const weiToken = regWei.data.sessionToken;

    // 1. Shu hosts a room; Wei joins by 6-char room code; Wu remains unclaimed -> becomes AI on start
    const created = await api<{ room: MultiplayerRoomSummary }>('/api/rooms', {
      method: 'POST',
      token: shuToken,
      body: { name: 'Battle for Hanzhong', hostFaction: 'shu' },
    });
    expect(created.status).toBe(200);
    const code = created.data.room.code;
    expect(code).toHaveLength(6);

    const joined = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/join`, {
      method: 'POST',
      token: weiToken,
      body: { faction: 'wei' },
    });
    expect(joined.status).toBe(200);
    expect(joined.data.room.seats.wei.playerName).toBe('Cao Mengde');

    // Non-host cannot launch
    const badStart = await api(`/api/rooms/${code}/start`, { method: 'POST', token: weiToken });
    expect(badStart.status).toBe(403);

    // Host launches campaign -> Wu auto-converts to AI, turn 1 starts on Wei
    const started = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/start`,
      { method: 'POST', token: shuToken }
    );
    expect(started.status).toBe(200);
    expect(started.data.room.status).toBe('active');
    expect(started.data.room.seats.wu.seatType).toBe('ai');
    expect(started.data.room.activeFaction).toBe('wei');
    expect(started.data.room.stateVersion).toBe(1);

    // 2. Shu cannot commit orders while it is Wei's turn!
    const illegalCommit = await api(`/api/rooms/${code}/commit`, {
      method: 'POST',
      token: shuToken,
      body: { expectedVersion: 1, state: started.data.state },
    });
    expect(illegalCommit.status).toBe(403);

    // 3. Wei develops Luoyang & unlocks 'stirrups' intra-turn, then ends turn
    let weiState = started.data.state;
    weiState = performDevelopCity(weiState, 'wei', 'luoyang', true);
    weiState = {
      ...weiState,
      factions: { ...weiState.factions, wei: { ...weiState.factions.wei, gold: 2000 } },
      chrono: { ...weiState.chrono, innovationPoints: 3 },
    };
    weiState = performResearchTech(weiState, 'stirrups');

    const weiIntra = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/commit`,
      {
        method: 'POST',
        token: weiToken,
        body: { expectedVersion: 1, state: weiState, endTurn: false },
      }
    );
    expect(weiIntra.status).toBe(200);
    expect(weiIntra.data.room.stateVersion).toBe(2);

    // Stale expectedVersion = 1 is rejected with 409 Conflict
    const staleCommit = await api(`/api/rooms/${code}/commit`, {
      method: 'POST',
      token: weiToken,
      body: { expectedVersion: 1, state: weiState, endTurn: false },
    });
    expect(staleCommit.status).toBe(409);

    // Wei finishes turn -> rotates to Shu!
    const weiEnd = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/commit`,
      {
        method: 'POST',
        token: weiToken,
        body: {
          expectedVersion: 2,
          state: weiIntra.data.state,
          endTurn: true,
          aiConfig: { provider: 'heuristic' },
        },
      }
    );
    expect(weiEnd.status).toBe(200);
    expect(weiEnd.data.room.activeFaction).toBe('shu');
    expect(weiEnd.data.state.playerFaction).toBe('shu');

    // 4. Shu unlocks 'gunpowder' and ends turn -> Wu (AI) acts & season advances to Turn 2 Summer!
    let shuTurnState = weiEnd.data.state;
    shuTurnState = {
      ...shuTurnState,
      factions: { ...shuTurnState.factions, shu: { ...shuTurnState.factions.shu, gold: 2500 } },
      chrono: { ...shuTurnState.chrono, innovationPoints: 4 },
    };
    shuTurnState = performResearchTech(shuTurnState, 'gunpowder', 'zhugeliang');

    const shuEnd = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/commit`,
      {
        method: 'POST',
        token: shuToken,
        body: {
          expectedVersion: weiEnd.data.room.stateVersion,
          state: shuTurnState,
          endTurn: true,
          aiConfig: { provider: 'heuristic' },
        },
      }
    );
    expect(shuEnd.status).toBe(200);
    expect(shuEnd.data.room.turn).toBe(2);
    expect(shuEnd.data.room.season).toBe('summer');
    expect(shuEnd.data.room.activeFaction).toBe('wei');

    // 5. Re-fetching the room later restores full persistent world with both players' independent techs!
    const resumed = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}`,
      { token: shuToken }
    );
    expect(resumed.status).toBe(200);
    expect(resumed.data.room.myFaction).toBe('shu');
    expect(factionHasTech(resumed.data.state, 'wei', 'stirrups')).toBe(true);
    expect(factionHasTech(resumed.data.state, 'shu', 'gunpowder')).toBe(true);
  });

  it('supports Turning Point theater rooms (Xiangfan 219), per-seat Chrono-Loadouts, and authoritative per-turn timers', async () => {
    const regShu = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'guanyu_p1', password: 'shu219', displayName: 'Guan Yunchang' },
    });
    const regWei = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'caoren_p2', password: 'wei219', displayName: 'Cao Zixiao' },
    });
    const shuToken = regShu.data.sessionToken;
    const weiToken = regWei.data.sessionToken;

    // 1. Host creates a Xiangfan (219 AD) Turning Point room with a 2-minute turn timer and Gunpowder loadout
    const created = await api<{ room: MultiplayerRoomSummary }>('/api/rooms', {
      method: 'POST',
      token: shuToken,
      body: {
        name: 'Xiangfan Blitz',
        scenarioId: 'xiangfan_219',
        turnTimerSeconds: 120,
        loadoutTech: 'gunpowder',
        hostFaction: 'shu',
      },
    });
    expect(created.status).toBe(200);
    const code = created.data.room.code;
    expect(created.data.room.scenarioId).toBe('xiangfan_219');
    expect(created.data.room.mode).toBe('theater_campaign');
    expect(created.data.room.turnTimerSeconds).toBe(120);
    expect(created.data.room.month).toBe(7);
    expect(created.data.room.maxTurns).toBe(12);
    expect(created.data.room.cityCounts).toEqual({ wei: 2, shu: 4, wu: 3, neutral: 0 });
    expect(created.data.room.seats.shu.loadoutTech).toBe('gunpowder');

    // 2. Wei joins and selects Optical Spyglasses; cannot alter Shu's loadout (403)
    const joined = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/join`, {
      method: 'POST',
      token: weiToken,
      body: { faction: 'wei' },
    });
    expect(joined.status).toBe(200);

    const weiLoadout = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/loadout`, {
      method: 'POST',
      token: weiToken,
      body: { faction: 'wei', loadoutTech: 'spyglass' },
    });
    expect(weiLoadout.status).toBe(200);
    expect(weiLoadout.data.room.seats.wei.loadoutTech).toBe('spyglass');

    const badLoadout = await api(`/api/rooms/${code}/loadout`, {
      method: 'POST',
      token: weiToken,
      body: { faction: 'shu', loadoutTech: 'medicine' },
    });
    expect(badLoadout.status).toBe(403);

    // Host configures Wu as AI with Medicine loadout, and toggles timer 300s -> 120s
    await api(`/api/rooms/${code}/seat`, {
      method: 'POST',
      token: shuToken,
      body: { faction: 'wu', seatType: 'ai' },
    });
    const wuLoadout = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/loadout`, {
      method: 'POST',
      token: shuToken,
      body: { faction: 'wu', loadoutTech: 'medicine' },
    });
    expect(wuLoadout.status).toBe(200);
    expect(wuLoadout.data.room.seats.wu.loadoutTech).toBe('medicine');

    const timer5m = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/config`, {
      method: 'POST',
      token: shuToken,
      body: { turnTimerSeconds: 300 },
    });
    expect(timer5m.status).toBe(200);
    expect(timer5m.data.room.turnTimerSeconds).toBe(300);

    const timer2m = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/config`, {
      method: 'POST',
      token: shuToken,
      body: { turnTimerSeconds: 120 },
    });
    expect(timer2m.data.room.turnTimerSeconds).toBe(120);

    // 3. Launch campaign -> 9 cities, independent starting Chrono-Loadouts, live turnDeadlineAt!
    const started = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/start`,
      { method: 'POST', token: shuToken }
    );
    expect(started.status).toBe(200);
    expect(Object.keys(started.data.state.cities)).toHaveLength(9);
    expect(started.data.state.scenario?.scenarioId).toBe('xiangfan_219');
    expect(started.data.room.activeFaction).toBe('wei');
    expect(started.data.room.turnDeadlineAt).toBeTruthy();
    expect(factionHasTech(started.data.state, 'wei', 'spyglass')).toBe(true);
    expect(factionHasTech(started.data.state, 'shu', 'gunpowder')).toBe(true);
    expect(factionHasTech(started.data.state, 'wu', 'medicine')).toBe(true);

    // 4. Premature timeout claim is rejected with 409
    const earlyTimeout = await api(`/api/rooms/${code}/timeout`, {
      method: 'POST',
      token: shuToken,
    });
    expect(earlyTimeout.status).toBe(409);

    // 5. Once deadline passes, seated player can advance expired turn cleanly -> rotates Wei -> Shu!
    const expiredIso = new Date(Date.now() - 130_000).toISOString();
    db.prepare(`UPDATE mp_rooms SET turn_started_at = ? WHERE code = ?`).run(expiredIso, code);

    const timedOut = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/timeout`,
      {
        method: 'POST',
        token: shuToken,
        body: { aiConfig: { provider: 'heuristic' }, language: 'en' },
      }
    );
    expect(timedOut.status).toBe(200);
    expect(timedOut.data.room.activeFaction).toBe('shu');
    expect(timedOut.data.state.playerFaction).toBe('shu');
    expect(
      timedOut.data.state.chronicle.some((c) => c.text.en.includes('Turn timer expired'))
    ).toBe(true);

    // 6. Shu ends turn -> AI Wu acts & calendar advances to Month 2 (Aug 219 AD) with turning-point event!
    const shuEnd = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/commit`,
      {
        method: 'POST',
        token: shuToken,
        body: {
          expectedVersion: timedOut.data.room.stateVersion,
          state: timedOut.data.state,
          endTurn: true,
          aiConfig: { provider: 'heuristic' },
        },
      }
    );
    expect(shuEnd.status).toBe(200);
    expect(shuEnd.data.room.turn).toBe(2);
    expect(shuEnd.data.room.month).toBe(8);
    expect(shuEnd.data.room.activeFaction).toBe('wei');
    expect(shuEnd.data.state.activeEvent?.id).toBe('xf_han_flood');
  });

  it('idempotently migrates a legacy SQLite database without scenario_id, turn_timer_seconds, or loadout_tech columns', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-legacy-db-'));
    const dbPath = path.join(tmpDir, 'legacy.db');
    try {
      // Seed an old schema DB matching Pass 1 / pre-Pass 2 Railway volume
      const raw = new Database(dbPath);
      raw.exec(`
        CREATE TABLE users (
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
        CREATE TABLE mp_rooms (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE COLLATE NOCASE,
          name TEXT NOT NULL,
          host_user_id TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'lobby',
          active_faction TEXT NOT NULL DEFAULT 'wei',
          state_version INTEGER NOT NULL DEFAULT 0,
          summary_json TEXT NOT NULL DEFAULT '{}',
          state_json TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE mp_room_players (
          room_id TEXT NOT NULL,
          faction TEXT NOT NULL,
          seat_type TEXT NOT NULL DEFAULT 'human',
          user_id TEXT,
          player_name TEXT NOT NULL DEFAULT '',
          avatar TEXT NOT NULL DEFAULT 'male',
          last_seen_at TEXT,
          PRIMARY KEY (room_id, faction)
        );
        INSERT INTO users (id, display_name, created_at, updated_at) VALUES ('u1', 'Old Host', '2026-01-01', '2026-01-01');
        INSERT INTO mp_rooms (id, code, name, host_user_id, created_at, updated_at)
        VALUES ('r1', 'LEGACY', 'Old Campaign', 'u1', '2026-01-01', '2026-01-01');
        INSERT INTO mp_room_players (room_id, faction, seat_type, user_id, player_name)
        VALUES ('r1', 'shu', 'human', 'u1', 'Old Host');
      `);
      raw.close();

      // Re-opening via openDatabase migrates cleanly and preserves existing room with default grand_214
      const migrated = openDatabase(dbPath);
      try {
        const roomRow = migrated
          .prepare(`SELECT scenario_id, turn_timer_seconds, turn_started_at FROM mp_rooms WHERE code = 'LEGACY'`)
          .get() as { scenario_id: string; turn_timer_seconds: number | null; turn_started_at: string | null };
        expect(roomRow).toEqual({
          scenario_id: 'grand_214',
          turn_timer_seconds: null,
          turn_started_at: null,
        });
        const playerRow = migrated
          .prepare(`SELECT loadout_tech FROM mp_room_players WHERE room_id = 'r1' AND faction = 'shu'`)
          .get() as { loadout_tech: string | null };
        expect(playerRow.loadout_tech).toBeNull();
      } finally {
        migrated.close();
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('supports deployment healthcheck, API 404 JSON, HTTPS proxy cookies, and Railway volume DB paths', async () => {
    const health = await api<{ ok: boolean; service: string; persistence: string }>('/api/health');
    expect(health.status).toBe(200);
    expect(health.data).toEqual({ ok: true, service: 'threekindom-ai', persistence: 'sqlite' });

    const missing = await api<{ error: string }>('/api/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.data.error).toBe('API route not found');

    const httpRes = await fetch(`${baseUrl}/api/auth/me?autoGuest=1`);
    expect(httpRes.headers.get('set-cookie')).toContain('HttpOnly; SameSite=Lax; Max-Age=');
    expect(httpRes.headers.get('set-cookie')).not.toContain('Secure');

    const httpsRes = await fetch(`${baseUrl}/api/auth/me?autoGuest=1`, {
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(httpsRes.headers.get('set-cookie')).toContain('HttpOnly; SameSite=Lax; Secure; Max-Age=');

    const prevDbPath = process.env.DB_PATH;
    const prevMount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
    try {
      delete process.env.DB_PATH;
      process.env.RAILWAY_VOLUME_MOUNT_PATH = '/data';
      expect(resolveDatabasePath()).toBe('/data/threekindoms.db');

      process.env.DB_PATH = '/custom/game.db';
      expect(resolveDatabasePath()).toBe('/custom/game.db');
      expect(resolveDatabasePath(':memory:')).toBe(':memory:');
    } finally {
      if (prevDbPath === undefined) delete process.env.DB_PATH;
      else process.env.DB_PATH = prevDbPath;
      if (prevMount === undefined) delete process.env.RAILWAY_VOLUME_MOUNT_PATH;
      else process.env.RAILWAY_VOLUME_MOUNT_PATH = prevMount;
    }
  });

  it('supports 10-zhuhou early-stage multiplayer rooms (Warlords 194 AD) with Lü Bu, Yuan Shao, and Zhang Lu seats', async () => {
    const regLubu = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'lubu_194', password: 'fengxian', displayName: 'Flying General' },
    });
    const regYuan = await api<{ sessionToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { username: 'yuanshao_194', password: 'ben_chu', displayName: 'Lord Yuan' },
    });
    const lubuToken = regLubu.data.sessionToken;
    const yuanToken = regYuan.data.sessionToken;

    const created = await api<{ room: MultiplayerRoomSummary }>('/api/rooms', {
      method: 'POST',
      token: lubuToken,
      body: {
        name: 'Warlords 194 Clash',
        scenarioId: 'warlords_194',
        hostFaction: 'lubu',
      },
    });
    expect(created.status).toBe(200);
    const code = created.data.room.code;
    expect(Object.keys(created.data.room.seats)).toHaveLength(10);
    expect(created.data.room.seats.zhanglu).toBeDefined();
    expect(created.data.room.seats.lubu.seatType).toBe('human');
    expect(created.data.room.seats.lubu.userId).toBeTruthy();

    // Second human joins as Yuan Shao (open seat)
    const joined = await api<{ room: MultiplayerRoomSummary }>(`/api/rooms/${code}/join`, {
      method: 'POST',
      token: yuanToken,
      body: { faction: 'yuan' },
    });
    expect(joined.status).toBe(200);
    expect(joined.data.room.myFaction).toBe('yuan');

    // Convert any remaining unclaimed human seat to AI before launching
    for (const [fid, seat] of Object.entries(joined.data.room.seats)) {
      if (seat.seatType === 'human' && !seat.userId) {
        await api(`/api/rooms/${code}/seat`, {
          method: 'POST',
          token: lubuToken,
          body: { faction: fid, seatType: 'ai' },
        });
      }
    }

    const started = await api<{ room: MultiplayerRoomSummary; state: GameState }>(
      `/api/rooms/${code}/start`,
      { method: 'POST', token: lubuToken, body: {} }
    );
    expect(started.status).toBe(200);
    expect(started.data.room.status).toBe('active');
    expect(started.data.state.year).toBe(194);
    expect(started.data.state.factions.lubu.bannerChar).toBe('吕');
    expect(started.data.state.factions.yuan.bannerChar).toBe('袁');
  });
});
