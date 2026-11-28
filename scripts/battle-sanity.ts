/**
 * Battle sanity check: 104 assault cases, each auto-resolved many times, checked against what a
 * player would expect (more men win more, higher walls hold better, better generals win more...),
 * plus bookkeeping that must hold in every single battle (no men created, losses within what
 * marched, the War Room forecast close to what really happens). Night raid, bombard and sow
 * discord have their own formulas outside the tactical engine and are checked the same way.
 *
 *   npx tsx scripts/battle-sanity.ts [--seeds 60] [--out captures/battle-sanity.md]
 *
 * Exits non-zero when any check fails, so it can guard a balance change.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  applyTacticalBattleOutcome,
  buildAssaultConfig,
  createNewGame,
  estimateBattlePreview,
  performNightRaid,
  performSabotageBombard,
  performSowDiscord,
  type AttackOptions,
} from '../src/game/engine.js';
import {
  createTacticalBattle,
  extractTacticalBattleOutcome,
  resolveTacticalBattleByAI,
} from '../src/game/tacticalEngine.js';
import type { GameState, PlayableFactionId, TacticId } from '../src/game/types.js';

const args = process.argv.slice(2);
const argOf = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const SEEDS = Number(argOf('seeds', '100'));
const OUT = argOf('out', 'captures/battle-sanity.md');
/**
 * Win rates measured from SEEDS battles wobble: two cases with the same true odds differ by about 7
 * points at 100 battles (one standard deviation, at even odds), so a trend may backslide this much.
 */
const WIN_TOLERANCE = 15;
const LOSS_TOLERANCE = 8;
/** The forecast (FORECAST_SAMPLES battles) against the measured rate: over three deviations apart. */
const FORECAST_TOLERANCE = 25;

function rngOf(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------------------- the cases
type Setup = (g: GameState) => void;
interface Case {
  id: string;
  family: string;
  label: string;
  faction: PlayableFactionId;
  from: string;
  to: string;
  troops: number;
  tactic: TacticId;
  general?: string;
  opts?: AttackOptions;
  setup: Setup[];
}

const all = (setups: Setup[]): Setup => (g) => setups.forEach((s) => s(g));
const patchCity = (id: string, patch: Partial<GameState['cities'][string]>): Setup => (g) => {
  g.cities[id] = { ...g.cities[id], ...patch };
};
const patchGeneral = (id: string, patch: Partial<GameState['generals'][string]>): Setup => (g) => {
  g.generals[id] = { ...g.generals[id], ...patch };
};
/** Plenty of men in the city the army marches from, so any army size can be sent. */
const stocked = (city: string): Setup => patchCity(city, { troops: 200000 });
/** Every general in `city` goes elsewhere: only an explicitly named lead marches, or captains. */
const emptied = (city: string): Setup => (g) => {
  for (const h of Object.values(g.generals)) {
    if (h.cityId === city) g.generals[h.id] = { ...h, cityId: '__away__' };
  }
};
/** `city` is held by exactly `heroId` (or by captains alone). */
const heldBy = (city: string, heroId: string | null): Setup => (g) => {
  emptied(city)(g);
  if (heroId) {
    g.generals[heroId] = { ...g.generals[heroId], cityId: city, faction: g.cities[city].owner, status: 'active' };
  }
};
const duel = (winner: 'attacker' | 'defender', atk: string, def: string): AttackOptions => ({
  duelResult: { winner, attackerHeroId: atk, defenderHeroId: def, attackerHpLeft: 40, defenderHpLeft: 40, rounds: [], moraleBonus: 0, skillUsed: false },
});

const cases: Case[] = [];
const add = (c: Omit<Case, 'id'>) => cases.push({ ...c, id: String(cases.length + 1).padStart(3, '0') });

// A. More men: five fronts, the army size stepped up against the garrison as it stands
const fronts = [
  { key: 'A1', name: 'Shu Jiangling → Wei Xiangyang (river, walls 4, Cao Ren)', faction: 'shu' as const, from: 'jiangling', to: 'xiangyang', general: 'guanyu', garrison: 9500, ratios: [0.5, 1, 1.5, 2, 3, 4] },
  { key: 'A2', name: 'Shu Hanzhong → Shangyong (mountain, walls 3, Meng Da)', faction: 'shu' as const, from: 'hanzhong', to: 'shangyong', general: 'zhangfei', garrison: 5000, ratios: [0.5, 1, 1.5, 2, 3, 4] },
  { key: 'A3', name: 'Shu Jiangling → Wu Changsha (plains, walls 3, Lu Meng)', faction: 'shu' as const, from: 'jiangling', to: 'changsha', general: 'guanyu', garrison: 10200, ratios: [0.5, 1, 1.5, 2, 3, 4] },
  { key: 'A4', name: 'Wu Lujiang → Wei Hefei (fortress, walls 4, Zhang Liao)', faction: 'wu' as const, from: 'lujiang', to: 'hefei', general: 'ganning', garrison: 10500, ratios: [0.5, 1, 1.5, 2, 3, 4] },
  { key: 'A5', name: 'Wei Chencang → Shu Hanzhong (mountain, walls 4, three heroes)', faction: 'wei' as const, from: 'chencang', to: 'hanzhong', general: 'zhanghe', garrison: 11500, ratios: [1, 2, 3, 4, 5] },
];
for (const f of fronts) {
  for (const r of f.ratios) {
    add({ family: `${f.key} Army size: ${f.name}`, label: `${r}x (${Math.round(f.garrison * r).toLocaleString()})`, faction: f.faction, from: f.from, to: f.to, troops: Math.round(f.garrison * r), tactic: 'assault', general: f.general, setup: [stocked(f.from)] });
  }
}

// B. Higher walls, same army
for (const [key, to, garrison, general] of [['B1', 'xiangyang', 9500, 'guanyu'], ['B2', 'changsha', 10200, 'guanyu']] as const) {
  for (const d of [1, 2, 3, 4, 5]) {
    add({ family: `${key} Walls: 1.5x on ${to}`, label: `walls ${d}`, faction: 'shu', from: 'jiangling', to, troops: Math.round(garrison * 1.5), tactic: 'assault', general, setup: [stocked('jiangling'), patchCity(to, { defense: d })] });
  }
}

// C. War Room plans
for (const [key, from, to, garrison, general] of [
  ['C1', 'jiangling', 'xiangyang', 9500, 'guanyu'],
  ['C2', 'hanzhong', 'shangyong', 5000, 'zhangfei'],
  ['C3', 'jiangling', 'changsha', 10200, 'guanyu'],
] as const) {
  for (const t of ['assault', 'siege', 'ambush', 'fire'] as TacticId[]) {
    add({ family: `${key} Plans: 1.5x on ${to}`, label: t, faction: 'shu', from, to, troops: Math.round(garrison * 1.5), tactic: t, general, setup: [stocked(from)] });
  }
}

// D. Who leads: the named general marches alone (no deputies), weakest to strongest
const leadersXiangyang: Array<[string, string | undefined, Setup[]]> = [
  ['captains only', undefined, []],
  ['weak general W60 C60', 'liaohua', [patchGeneral('liaohua', { war: 60, command: 60, intellect: 60 })]],
  ['Liao Hua W82 C80', 'liaohua', []],
  ['Zhang Fei W98 C87', 'zhangfei', []],
  ['Guan Yu W98 C95', 'guanyu', []],
  ['Zhuge Liang W55 C96 (strategist)', 'zhugeliang', []],
];
for (const [label, general, extra] of leadersXiangyang) {
  add({ family: 'D1 Lead general alone: 1.9x on Xiangyang', label, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 18000, tactic: 'assault', general, setup: [stocked('jiangling'), emptied('jiangling'), ...extra] });
}
const leadersShangyong: Array<[string, string | undefined, Setup[]]> = [
  ['captains only', undefined, []],
  ['weak general W60 C60', 'liaohua', [patchGeneral('liaohua', { war: 60, command: 60, intellect: 60 })]],
  ['Wei Yan W93 C90', 'weiyan', []],
  ['Jiang Wei W91 C92', 'jiangwei', []],
  ['Zhang Fei W98 C87', 'zhangfei', []],
];
for (const [label, general, extra] of leadersShangyong) {
  add({ family: 'D2 Lead general alone: 1.3x on Shangyong', label, faction: 'shu', from: 'hanzhong', to: 'shangyong', troops: 6500, tactic: 'assault', general, setup: [stocked('hanzhong'), emptied('hanzhong'), ...extra] });
}

// E. Who defends Xiangyang against Guan Yu alone, strongest to weakest
const defenders: Array<[string, string | null, Setup[]]> = [
  ['Zhang Liao C95', 'zhangliao', []],
  ['Cao Ren C93', 'caoren', []],
  ['Wen Pin C86', 'wenpin', []],
  ['Zhen Ji C74', 'zhenji', []],
  ['weak general W46 C60', 'zhenji', [patchGeneral('zhenji', { command: 60 })]],
  ['captains only', null, []],
];
for (const [label, hero, extra] of defenders) {
  add({ family: 'E Defending general: Guan Yu alone, 1.5x on Xiangyang', label, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 14250, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), emptied('jiangling'), heldBy('xiangyang', hero), ...extra] });
}

// F. The pre-battle duel at three army sizes
for (const r of [1.2, 1.5, 2]) {
  for (const [label, opts] of [
    ['lost the duel', duel('defender', 'guanyu', 'caoren')],
    ['no duel', undefined],
    ['won the duel', duel('attacker', 'guanyu', 'caoren')],
  ] as const) {
    add({ family: `F Duel: Guan Yu ${r}x on Xiangyang`, label, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: Math.round(9500 * r), tactic: 'assault', general: 'guanyu', opts, setup: [stocked('jiangling')] });
  }
}

// G. Drill
for (const d of [10, 50, 90]) {
  add({ family: 'G1 Attacker drill: 1.4x on Xiangyang', label: `drill ${d}`, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 13300, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('jiangling', { troops: 200000, drill: d })] });
}
for (const d of [10, 50, 90]) {
  add({ family: 'G2 Defender drill: 1.4x on Xiangyang', label: `drill ${d}`, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 13300, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('xiangyang', { drill: d })] });
}

// H. A second army closing from another side
const shuShangyong: Setup = patchCity('shangyong', { owner: 'shu', troops: 40000 });
add({ family: 'H Pincer on Xiangyang (Shangyong also Shu)', label: '15k, one army', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 15000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), shuShangyong] });
add({ family: 'H Pincer on Xiangyang (Shangyong also Shu)', label: '10k + 5k pincer (same total)', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 10000, tactic: 'assault', general: 'guanyu', opts: { pincerFromCityId: 'shangyong', pincerTroops: 5000 }, setup: [stocked('jiangling'), shuShangyong] });
add({ family: 'H Pincer on Xiangyang (Shangyong also Shu)', label: '15k + 5k pincer (more men)', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 15000, tactic: 'assault', general: 'guanyu', opts: { pincerFromCityId: 'shangyong', pincerTroops: 5000 }, setup: [stocked('jiangling'), shuShangyong] });
add({ family: 'H Pincer on Changsha (from Wuling)', label: '12k, one army', faction: 'shu', from: 'jiangling', to: 'changsha', troops: 12000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), stocked('wuling')] });
add({ family: 'H Pincer on Changsha (from Wuling)', label: '12k + 4k pincer (more men)', faction: 'shu', from: 'jiangling', to: 'changsha', troops: 12000, tactic: 'assault', general: 'guanyu', opts: { pincerFromCityId: 'wuling', pincerTroops: 4000 }, setup: [stocked('jiangling'), stocked('wuling')] });

// I. The same fight on each kind of ground. Shangyong is inland, so its board follows its terrain
// (a city beside a river always fights on the river board, whatever its terrain says).
for (const terrain of ['plains', 'river', 'mountain', 'fortress'] as const) {
  add({ family: 'I Ground: Hanzhong 1.3x on Shangyong redrawn, walls 3, captains', label: terrain, faction: 'shu', from: 'hanzhong', to: 'shangyong', troops: 6500, tactic: 'assault', general: 'jiangwei', setup: [stocked('hanzhong'), patchCity('shangyong', { terrain, defense: 3 }), heldBy('shangyong', null)] });
}

// J. Extremes
add({ family: 'J Extremes on Xiangyang', label: '10x (95k)', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 95000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling')] });
add({ family: 'J Extremes on Xiangyang', label: '0.2x (1,900)', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 1900, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling')] });
add({ family: 'J Extremes on Xiangyang', label: '1k vs a 1k garrison', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 1000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('xiangyang', { troops: 1000 })] });
add({ family: 'J Extremes on Xiangyang', label: '20k vs a 300-man garrison', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 20000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('xiangyang', { troops: 300 })] });
add({ family: 'J Extremes on Xiangyang', label: '60k vs a 20k garrison (3x)', faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 60000, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('xiangyang', { troops: 20000 })] });

// K. Wu's fleet on a river city
for (const r of [1, 1.5, 2]) {
  add({ family: 'K Wu fleet: Jiangxia → Xiangyang', label: `${r}x with Cheng Pu`, faction: 'wu', from: 'jiangxia', to: 'xiangyang', troops: Math.round(9500 * r), tactic: 'assault', general: 'chengpu', setup: [stocked('jiangxia')] });
}

// L. The same odds at any size: 1.5x the garrison, from a small skirmish to a great siege
for (const garrison of [2000, 5000, 10000, 20000]) {
  add({ family: 'L Same odds at any size: 1.5x on Xiangyang', label: `${(1.5 * garrison).toLocaleString('en-US')} vs ${garrison.toLocaleString('en-US')}`, faction: 'shu', from: 'jiangling', to: 'xiangyang', troops: 1.5 * garrison, tactic: 'assault', general: 'guanyu', setup: [stocked('jiangling'), patchCity('xiangyang', { troops: garrison })] });
}

if (cases.length !== 104) throw new Error(`expected 104 cases, built ${cases.length}`);

// ------------------------------------------------------------------------------- running
interface Result {
  c: Case;
  win: number;
  forecast: number;
  atkLossPct: number;
  defLossPct: number;
  atkLoss: number;
  defLoss: number;
  sent: number;
  garrison: number;
  rounds: number;
  timeouts: number;
  fledPct: number;
  errors: string[];
}

function freshGame(c: Case): GameState {
  const g = createNewGame(c.faction);
  all(c.setup)(g);
  return g;
}

function run(c: Case): Result {
  const errors: string[] = [];
  let wins = 0, atkLoss = 0, defLoss = 0, rounds = 0, timeouts = 0, fled = 0, sent = 0;
  const garrison = freshGame(c).cities[c.to].troops;
  for (let i = 0; i < SEEDS; i++) {
    const game = freshGame(c);
    const config = buildAssaultConfig(game, c.faction, c.from, c.to, c.troops, c.tactic, c.general, false, c.opts ?? {});
    if (!config) {
      errors.push('the attack could not be ordered');
      break;
    }
    const rng = rngOf(7 + i * 7919);
    const end = resolveTacticalBattleByAI(createTacticalBattle(game, config, rng), rng);
    const out = extractTacticalBattleOutcome(end);
    sent = out.attackerStartTroops;

    // Bookkeeping every battle must keep
    if (!end.winner) errors.push(`seed ${i}: no winner`);
    if (out.attackerLosses < 0 || out.attackerLosses > out.attackerStartTroops) errors.push(`seed ${i}: attacker losses ${out.attackerLosses} of ${out.attackerStartTroops}`);
    if (out.defenderLosses < 0 || out.defenderLosses > out.defenderStartTroops) errors.push(`seed ${i}: defender losses ${out.defenderLosses} of ${out.defenderStartTroops}`);
    if (out.attackerRemainingTroops + out.attackerLosses !== out.attackerStartTroops) errors.push(`seed ${i}: attacker survivors and losses do not add up`);
    if (out.attackerEscapedTroops > out.attackerRemainingTroops) errors.push(`seed ${i}: more attackers fled than survived`);
    if (out.defenderStartTroops !== garrison) errors.push(`seed ${i}: battle fielded ${out.defenderStartTroops} defenders, city had ${garrison}`);

    const totalBefore = Object.values(game.cities).reduce((s, x) => s + x.troops, 0);
    const after = applyTacticalBattleOutcome(game, out, rng);
    const totalAfter = Object.values(after.cities).reduce((s, x) => s + x.troops, 0);
    if (totalAfter > totalBefore) errors.push(`seed ${i}: the realm gained ${totalAfter - totalBefore} men from a battle`);
    if (out.attackerWon) {
      if (after.cities[c.to].owner !== c.faction) errors.push(`seed ${i}: won but the city did not change hands`);
      if (after.cities[c.to].troops <= 0) errors.push(`seed ${i}: captured city left with no garrison`);
    } else if (after.cities[c.to].owner !== game.cities[c.to].owner) {
      errors.push(`seed ${i}: lost but the city changed hands`);
    }

    if (out.attackerWon) wins++;
    if (!out.attackerWon && end.round > end.maxRounds) timeouts++;
    atkLoss += out.attackerLosses;
    defLoss += out.defenderLosses;
    fled += out.attackerEscapedTroops;
    rounds += out.roundsPlayed;
  }
  const g = freshGame(c);
  const forecast = estimateBattlePreview(g, c.faction, c.from, c.to, c.troops, c.tactic, c.general, c.opts ?? {}).estimatedWinChance;
  const unique = [...new Set(errors)].slice(0, 4);
  return {
    c,
    win: Math.round((wins / SEEDS) * 100),
    forecast,
    atkLoss: Math.round(atkLoss / SEEDS),
    defLoss: Math.round(defLoss / SEEDS),
    atkLossPct: Math.round((atkLoss / SEEDS / Math.max(1, sent)) * 100),
    defLossPct: Math.round((defLoss / SEEDS / Math.max(1, garrison)) * 100),
    sent,
    garrison,
    rounds: +(rounds / SEEDS).toFixed(1),
    timeouts,
    fledPct: Math.round((fled / SEEDS / Math.max(1, sent)) * 100),
    errors: unique,
  };
}

/** Win rate over `n` more battles, on seeds that do not overlap the main run. */
function measureWin(c: Case, n: number, seedBase: number): number {
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const game = freshGame(c);
    const config = buildAssaultConfig(game, c.faction, c.from, c.to, c.troops, c.tactic, c.general, false, c.opts ?? {})!;
    const rng = rngOf(seedBase + i * 7919);
    if (extractTacticalBattleOutcome(resolveTacticalBattleByAI(createTacticalBattle(game, config, rng), rng)).attackerWon) wins++;
  }
  return Math.round((wins / n) * 100);
}

const started = Date.now();
const results = cases.map(run);
const byFamily = new Map<string, Result[]>();
for (const r of results) byFamily.set(r.c.family, [...(byFamily.get(r.c.family) ?? []), r]);
const fam = (prefix: string) => [...byFamily.entries()].find(([k]) => k.startsWith(prefix))![1];
const pick = (prefix: string, label: string) => fam(prefix).find((r) => r.c.label.startsWith(label))!;

// ------------------------------------------------------------------------------- expectations
interface Check { name: string; ok: boolean; detail: string }
const checks: Check[] = [];
const expect = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail });
const show = (rs: Result[], key: 'win' | 'atkLossPct') => rs.map((r) => `${r.c.label}: ${r[key]}%`).join(', ');

/** `rs` in order should rise (dir 1) or fall (dir -1) in `key`, allowing for noise. */
function trend(name: string, rs: Result[], key: 'win' | 'atkLossPct', dir: 1 | -1, tol: number) {
  let worst = 0;
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) worst = Math.max(worst, (rs[i][key] - rs[j][key]) * dir);
  }
  expect(name, worst <= tol, `${show(rs, key)}${worst > tol ? ` (backslides ${worst} points)` : ''}`);
}

for (const f of fronts) {
  const rs = fam(f.key);
  trend(`${f.key} more men never win less`, rs, 'win', 1, WIN_TOLERANCE);
  trend(`${f.key} more men lose a smaller share of the army`, rs, 'atkLossPct', -1, LOSS_TOLERANCE);
  expect(`${f.key} an army half the garrison's size does not take the city`, rs[0].win <= 5, show(rs.slice(0, 1), 'win'));
  const top = rs[rs.length - 1];
  expect(`${f.key} the largest army (${top.c.label}) takes the city`, top.win >= 90, show([top], 'win'));
}
trend('B1 higher walls never make Xiangyang easier', fam('B1'), 'win', -1, WIN_TOLERANCE);
trend('B1 higher walls cost the attacker more', fam('B1'), 'atkLossPct', 1, LOSS_TOLERANCE);
trend('B2 higher walls never make Changsha easier', fam('B2'), 'win', -1, WIN_TOLERANCE);
trend('B2 higher walls cost the attacker more', fam('B2'), 'atkLossPct', 1, LOSS_TOLERANCE);
// Walls are there to hold off a bigger army: against 1.5x the garrison their level must still count
for (const b of ['B1', 'B2']) {
  const rs = fam(b);
  expect(`${b} walls 5 hold far better than walls 1 against 1.5x the garrison`, rs[0].win - rs[rs.length - 1].win >= 40, show(rs, 'win'));
}
expect('C1 Siege Engines do at least as well as a Frontal Assault against walls 4', pick('C1', 'siege').win >= pick('C1', 'assault').win - WIN_TOLERANCE, show(fam('C1'), 'win'));
expect('C1 Siege Engines cost no more men than a Frontal Assault against walls 4', pick('C1', 'siege').atkLossPct <= pick('C1', 'assault').atkLossPct + LOSS_TOLERANCE, show(fam('C1'), 'atkLossPct'));
const fighters = fam('D1').filter((r) => !r.c.label.includes('strategist'));
trend('D1 a better fighting general never wins less (captains → Guan Yu)', fighters, 'win', 1, WIN_TOLERANCE);
expect('D1 Guan Yu clearly outperforms captains', pick('D1', 'Guan Yu').win >= pick('D1', 'captains').win + 30, show(fam('D1'), 'win'));
// On a forested mountain board the defenders' Fire Attack decides a lot, and its odds turn on
// Intellect, so a low-INT brute (Zhang Fei, INT 56) is not expected to beat an all-rounder there.
expect('D2 the best all-round general (Jiang Wei W91 I93 C92) clearly beats captains', pick('D2', 'Jiang Wei').win >= pick('D2', 'captains').win + 20, show(fam('D2'), 'win'));
expect('D2 no named general does worse than captains', fam('D2').every((r) => r.win >= pick('D2', 'captains').win - WIN_TOLERANCE), show(fam('D2'), 'win'));
{
  const rs = fam('I Ground');
  expect('I the ground changes the battle', new Set(rs.map((r) => `${r.win}/${r.atkLoss}`)).size > 1, show(rs, 'win'));
}
trend('E a weaker defending general never holds better', fam('E'), 'win', 1, WIN_TOLERANCE);
expect('E a defending great general matters', pick('E', 'captains').win >= pick('E', 'Cao Ren').win + 30, show(fam('E'), 'win'));
for (const r of [1.2, 1.5, 2]) {
  const rs = fam(`F Duel: Guan Yu ${r}x`);
  trend(`F winning the duel never hurts (${r}x)`, rs, 'win', 1, WIN_TOLERANCE);
}
trend('G1 better-drilled attackers never win less', fam('G1'), 'win', 1, WIN_TOLERANCE);
trend('G2 better-drilled defenders never hold worse', fam('G2'), 'win', -1, WIN_TOLERANCE);
expect('H adding a pincer army to the same assault never wins less (Xiangyang)', pick('H Pincer on Xiangyang', '15k + 5k').win >= pick('H Pincer on Xiangyang', '15k, one').win - WIN_TOLERANCE, show(fam('H Pincer on Xiangyang'), 'win'));
expect('H adding a pincer army to the same assault never wins less (Changsha)', pick('H Pincer on Changsha', '12k + 4k').win >= pick('H Pincer on Changsha', '12k, one').win - WIN_TOLERANCE, show(fam('H Pincer on Changsha'), 'win'));
expect('J 10x takes the city cheaply', pick('J', '10x').win >= 95 && pick('J', '10x').atkLossPct <= 15, `${pick('J', '10x').win}% win, ${pick('J', '10x').atkLossPct}% of the army lost`);
expect('J 0.2x never takes the city', pick('J', '0.2x').win === 0, show([pick('J', '0.2x')], 'win'));
expect('J 20k against 300 men wins at almost no cost', pick('J', '20k vs a 300').win >= 98 && pick('J', '20k vs a 300').atkLoss <= 600, `${pick('J', '20k vs a 300').win}% win, ${pick('J', '20k vs a 300').atkLoss} men lost`);
expect('J 60k against 20k behind walls 4 (3x) takes the city', pick('J', '60k').win >= 90, show([pick('J', '60k')], 'win'));
expect('J equal tiny forces: the walls hold', pick('J', '1k vs').win <= 50, show([pick('J', '1k vs')], 'win'));
{
  const rs = fam('L Same odds');
  const wins = rs.map((r) => r.win);
  expect('L the odds turn on the ratio of the armies, not their size', Math.max(...wins) - Math.min(...wins) <= 20, show(rs, 'win'));
}
for (const r of results) {
  if (r.errors.length) expect(`${r.c.id} bookkeeping`, false, r.errors.join('; '));
  if (Math.abs(r.forecast - r.win) > FORECAST_TOLERANCE) {
    // Two noisy numbers can land far apart by chance; settle it with a much larger measurement.
    const settled = measureWin(r.c, 400, 500000);
    expect(
      `${r.c.id} War Room forecast within ${FORECAST_TOLERANCE} points of the outcome`,
      Math.abs(r.forecast - settled) <= 20,
      `${r.c.family} / ${r.c.label}: forecast ${r.forecast}%, measured ${r.win}% over ${SEEDS} battles and ${settled}% over 400`
    );
  }
}
expect('every battle in every case kept its books', results.every((r) => r.errors.length === 0), `${results.filter((r) => r.errors.length).length} cases with errors`);

// ------------------------------------------------------------------------------- special operations
// Night raid, bombard and sow discord do not go through the tactical engine: each is its own
// formula in engine.ts. They used to scale with the size of the *target* garrison and ignore the
// men actually sent (a 1,354-rider raid killed 3,960 of 16,279), so they get the same treatment.
type OpKind = 'raid' | 'bombard' | 'discord';
interface OpCase { family: string; label: string; kind: OpKind; source: number; garrison: number; setup: Setup[] }
interface OpResult { c: OpCase; sent: number; kills: number; lost: number; killPct: number; lostPct: number; errors: string[] }
// Wei's Chencang against Shu's Hanzhong (mountain, walls 4), led by Zhang He, as in the reports.
const opCases: OpCase[] = [];
const addOp = (c: OpCase) => opCases.push(c);
for (const g of [1000, 2000, 5000, 10000, 16279, 30000]) {
  addOp({ family: 'O1 Raid: 5,400 in Chencang against a garrison of', label: g.toLocaleString('en-US'), kind: 'raid', source: 5400, garrison: g, setup: [] });
}
for (const s of [2600, 5400, 10000, 20000]) {
  addOp({ family: 'O2 Raid: Chencang sends a bigger detachment against 16k', label: `${s.toLocaleString('en-US')} in Chencang`, kind: 'raid', source: s, garrison: 16000, setup: [] });
}
for (const w of [55, 75, 90, 100]) {
  addOp({ family: 'O3 Raid: a better raider kills more (5,400 vs 16k)', label: `Zhang He at War ${w}`, kind: 'raid', source: 5400, garrison: 16000, setup: [patchGeneral('zhanghe', { war: w })] });
}
for (const d of [1, 3, 5]) {
  addOp({ family: 'O4 Raid: walls shelter the garrison (5,400 vs 16k)', label: `walls ${d}`, kind: 'raid', source: 5400, garrison: 16000, setup: [patchCity('hanzhong', { defense: d })] });
}
for (const g of [1000, 2000, 5000, 16000, 30000]) {
  addOp({ family: 'O5 Bombard: 8,000 in Chencang against a garrison of', label: g.toLocaleString('en-US'), kind: 'bombard', source: 8000, garrison: g, setup: [] });
}
for (const s of [2600, 8000, 20000]) {
  addOp({ family: 'O6 Bombard with gunpowder: detachment size against 16k', label: `${s.toLocaleString('en-US')} in Chencang`, kind: 'bombard', source: s, garrison: 16000, setup: [(g) => { g.chrono = { ...g.chrono, unlockedTechs: [...g.chrono.unlockedTechs, 'gunpowder'] }; }] });
}
for (const g of [1000, 2000, 5000, 16000, 30000]) {
  addOp({ family: 'O7 Sow discord against a garrison of', label: g.toLocaleString('en-US'), kind: 'discord', source: 8000, garrison: g, setup: [] });
}

function runOp(c: OpCase): OpResult {
  const errors: string[] = [];
  let kills = 0, lost = 0, sent = 0;
  for (let i = 0; i < SEEDS; i++) {
    const g = createNewGame('wei');
    patchCity('chencang', { troops: c.source })(g);
    patchCity('hanzhong', { troops: c.garrison })(g);
    g.factions.wei = { ...g.factions.wei, gold: 99999 };
    all(c.setup)(g);
    const rng = rngOf(11 + i * 7919);
    const after =
      c.kind === 'raid' ? performNightRaid(g, 'wei', 'chencang', 'hanzhong', 'zhanghe', false, rng)
      : c.kind === 'bombard' ? performSabotageBombard(g, 'wei', 'chencang', 'hanzhong', 'zhanghe', false, rng)
      : performSowDiscord(g, 'wei', 'hanzhong', 'simayi', false, rng);
    const op = after.lastOperation;
    if (!op || after === g) { errors.push('the operation could not be ordered'); break; }
    const detachment = op.detachmentTroops ?? 0;
    if (c.kind !== 'discord') {
      if (!detachment) errors.push(`seed ${i}: no detachment on the report, so the war scene has to invent one`);
      if (detachment > c.source - 1500) errors.push(`seed ${i}: sent ${detachment} of ${c.source}, below the 1,500 the city keeps`);
      if (op.friendlyTroopsLost > detachment) errors.push(`seed ${i}: lost ${op.friendlyTroopsLost} of a ${detachment}-man detachment`);
      if (after.cities.chencang.troops !== c.source - op.friendlyTroopsLost) errors.push(`seed ${i}: Chencang's troops do not match the reported losses`);
    }
    const killCap = c.kind === 'raid' ? detachment * 1.1 : c.kind === 'bombard' ? detachment * 1.5 : c.garrison * 0.16;
    if (op.enemyTroopsLost > killCap) errors.push(`seed ${i}: ${op.enemyTroopsLost} killed, more than ${Math.round(killCap)} (${c.kind === 'discord' ? '16% of the garrison' : `from ${detachment} men`})`);
    if (after.cities.hanzhong.troops !== c.garrison - op.enemyTroopsLost) errors.push(`seed ${i}: Hanzhong's troops do not match the reported losses`);
    if (after.cities.hanzhong.troops < Math.min(500, c.garrison)) errors.push(`seed ${i}: garrison pushed below 500`);
    if (after.cities.hanzhong.owner !== g.cities.hanzhong.owner) errors.push(`seed ${i}: an operation took the city`);
    kills += op.enemyTroopsLost; lost += op.friendlyTroopsLost; sent = detachment;
  }
  return {
    c, sent,
    kills: Math.round(kills / SEEDS), lost: Math.round(lost / SEEDS),
    killPct: Math.round((kills / SEEDS / c.garrison) * 100),
    lostPct: Math.round((lost / SEEDS / Math.max(1, sent)) * 100),
    errors: [...new Set(errors)].slice(0, 4),
  };
}

const opResults = opCases.map(runOp);
const opFam = (prefix: string) => opResults.filter((r) => r.c.family.startsWith(prefix));
const showOp = (rs: OpResult[], key: 'kills' | 'lost' | 'killPct') => rs.map((r) => `${r.c.label}: ${r[key].toLocaleString('en-US')}${key === 'killPct' ? '%' : ''}`).join(', ');
const rising = (rs: OpResult[], key: 'kills' | 'lost', tol = 0.05) => rs.every((r, i) => i === 0 || r[key] >= rs[i - 1][key] * (1 - tol));
{
  const rs = opFam('O1');
  const big = rs.filter((r) => r.c.garrison >= 10000).map((r) => r.kills);
  expect('O1 a raid kills about the same from any big garrison: the detachment, not the target, sets the toll', Math.max(...big) <= Math.min(...big) * 1.15, showOp(rs, 'kills'));
  expect('O1 a raid never kills more than 15% of the garrison', rs.every((r) => r.killPct <= 15), showOp(rs, 'killPct'));
  expect('O1 raiders lose under a quarter of the detachment', rs.every((r) => r.lostPct < 25), rs.map((r) => `${r.c.label}: ${r.lostPct}%`).join(', '));
  expect('O1 a raid on a big garrison kills at least twice what it loses', rs.filter((r) => r.c.garrison >= 5000).every((r) => r.kills >= r.lost * 2), rs.map((r) => `${r.c.label}: ${r.kills}/${r.lost}`).join(', '));
  expect('O1 a raid never loses more than it kills, even against a tiny garrison', rs.every((r) => r.kills >= r.lost), rs.map((r) => `${r.c.label}: ${r.kills}/${r.lost}`).join(', '));
}
expect('O2 a bigger detachment kills more', rising(opFam('O2'), 'kills'), showOp(opFam('O2'), 'kills'));
expect('O3 a better raider kills more', rising(opFam('O3'), 'kills'), showOp(opFam('O3'), 'kills'));
expect('O4 higher walls shelter the garrison from raids', opFam('O4')[0].kills > opFam('O4')[2].kills, showOp(opFam('O4'), 'kills'));
{
  const rs = opFam('O5');
  expect('O5 bombard crews lose under 40% of the detachment', rs.every((r) => r.lostPct < 40), rs.map((r) => `${r.c.label}: ${r.lost} of ${r.sent} (${r.lostPct}%)`).join(', '));
  expect('O5 a bombard never burns more than 14% of any garrison without gunpowder', rs.every((r) => r.killPct <= 14), showOp(rs, 'killPct'));
  expect('O5 a small garrison cannot sally harder than it burns', rs.every((r) => r.lost <= r.kills), rs.map((r) => `${r.c.label}: ${r.kills}/${r.lost}`).join(', '));
}
expect('O6 a bigger detachment never burns less', rising(opFam('O6'), 'kills'), showOp(opFam('O6'), 'kills'));
{
  const rs = opFam('O7');
  expect('O7 desertions are a share of the garrison: small garrisons lose few, large ones more', rs.every((r) => r.killPct <= 16) && rising(rs, 'kills'), `${showOp(rs, 'kills')} (${rs.map((r) => `${r.killPct}%`).join(', ')})`);
}
for (const r of opResults) if (r.errors.length) expect(`${r.c.family} ${r.c.label} bookkeeping`, false, r.errors.join('; '));
expect('every special operation kept its books', opResults.every((r) => r.errors.length === 0), `${opResults.filter((r) => r.errors.length).length} cases with errors`);

// ------------------------------------------------------------------------------- report
const failed = checks.filter((c) => !c.ok);
const lines: string[] = [];
lines.push(`# Battle sanity check`, '');
lines.push(`${cases.length} cases × ${SEEDS} auto-resolved battles, plus a War Room forecast for each. ${checks.length - failed.length} of ${checks.length} checks pass. Took ${Math.round((Date.now() - started) / 1000)} s.`, '');
lines.push(`## Failed checks`, '');
lines.push(failed.length ? failed.map((c) => `- **${c.name}**: ${c.detail}`).join('\n') : 'None.', '');
lines.push(`## All cases`, '');
for (const [family, rs] of byFamily) {
  lines.push(`### ${family}`, '');
  lines.push('| # | Case | Win | Forecast | Attacker lost | Defender lost | Rounds | Ran out of time | Fled |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rs) {
    lines.push(`| ${r.c.id} | ${r.c.label} | ${r.win}% | ${r.forecast}% | ${r.atkLoss.toLocaleString()} of ${r.sent.toLocaleString()} (${r.atkLossPct}%) | ${r.defLoss.toLocaleString()} of ${r.garrison.toLocaleString()} (${r.defLossPct}%) | ${r.rounds} | ${r.timeouts} | ${r.fledPct}% |`);
  }
  lines.push('');
}
lines.push(`## Special operations`, '', `Raid, bombard and sow discord, each run ${SEEDS} times: Wei's Chencang against Shu's Hanzhong.`, '');
for (const fam of [...new Set(opResults.map((r) => r.c.family))]) {
  lines.push(`### ${fam}`, '');
  lines.push('| Case | Sent | Enemy lost | Of garrison | Own lost | Of sent |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const r of opResults.filter((x) => x.c.family === fam)) {
    lines.push(`| ${r.c.label} | ${r.sent ? r.sent.toLocaleString('en-US') : '—'} | ${r.kills.toLocaleString('en-US')} | ${r.killPct}% | ${r.lost.toLocaleString('en-US')} | ${r.sent ? `${r.lostPct}%` : '—'} |`);
  }
  lines.push('');
}
lines.push(`## Passed checks`, '', checks.filter((c) => c.ok).map((c) => `- ${c.name}: ${c.detail}`).join('\n'), '');
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join('\n'));
console.log(`${checks.length - failed.length}/${checks.length} checks pass. Report: ${OUT}`);
for (const c of failed) console.log(`FAIL ${c.name}: ${c.detail}`);
process.exit(failed.length ? 1 : 0);
