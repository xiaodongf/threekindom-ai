import {
  createInitialCities,
  createInitialDiplomacy,
  createInitialFactions,
  createInitialGenerals,
} from '../data.js';
import { createDiplomacyForFactions, getActiveFactionIds } from '../factions.js';
import { createMasterHeroCatalog } from '../heroes.js';
import type {
  City,
  DiplomacyRelation,
  FactionState,
  GameModeId,
  GameState,
  General,
  Language,
  PlayableFactionId,
  ScenarioRuntimeState,
  Season,
} from '../types.js';
import { COALITION_190_SCENARIO } from './coalition190.js';
import { GRAND_214_SCENARIO } from './grand214.js';
import { GUANDU_200_SCENARIO } from './guandu200.js';
import { RED_CLIFFS_208_SCENARIO } from './redCliffs208.js';
import type {
  ScenarioDefinition,
  ScenarioReinforcementWave,
  ScenarioScoreboard,
  ScenarioScoreEntry,
  ScenarioStoryResolution,
} from './types.js';
import { WARLORDS_194_SCENARIO } from './warlords194.js';
import { XIANGFAN_219_SCENARIO } from './xiangfan219.js';

export const DEFAULT_SCENARIO_ID = GRAND_214_SCENARIO.id;

export const SCENARIOS: Record<string, ScenarioDefinition> = {
  [COALITION_190_SCENARIO.id]: COALITION_190_SCENARIO,
  [WARLORDS_194_SCENARIO.id]: WARLORDS_194_SCENARIO,
  [GUANDU_200_SCENARIO.id]: GUANDU_200_SCENARIO,
  [RED_CLIFFS_208_SCENARIO.id]: RED_CLIFFS_208_SCENARIO,
  [GRAND_214_SCENARIO.id]: GRAND_214_SCENARIO,
  [XIANGFAN_219_SCENARIO.id]: XIANGFAN_219_SCENARIO,
};

/** Scenarios in historical chronological order (190 AD -> 219 AD) for the Era Picker. */
export const SCENARIO_ORDER: string[] = [
  COALITION_190_SCENARIO.id,
  WARLORDS_194_SCENARIO.id,
  GUANDU_200_SCENARIO.id,
  RED_CLIFFS_208_SCENARIO.id,
  GRAND_214_SCENARIO.id,
  XIANGFAN_219_SCENARIO.id,
];

const MONTH_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTH_ZH = [
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
] as const;

const SEASON_EN: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

const SEASON_ZH: Record<Season, string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

export function getScenarioDefinition(scenarioId?: string | null): ScenarioDefinition {
  if (scenarioId && SCENARIOS[scenarioId]) {
    return SCENARIOS[scenarioId];
  }
  return GRAND_214_SCENARIO;
}

export function listScenarios(mode?: GameModeId): ScenarioDefinition[] {
  const ordered = SCENARIO_ORDER.map((id) => SCENARIOS[id]).filter(Boolean);
  return mode ? ordered.filter((s) => s.mode === mode) : ordered;
}

export function isTheaterScenario(state: Pick<GameState, 'scenario'>): boolean {
  return state.scenario?.mode === 'theater_campaign';
}

export function seasonForMonth(month: number): Season {
  const m = ((Math.floor(month) - 1) % 12 + 12) % 12 + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export function formatMonthName(month: number, lang: Language): string {
  const idx = ((Math.floor(month) - 1) % 12 + 12) % 12;
  return lang === 'zh' ? MONTH_ZH[idx] : MONTH_EN[idx];
}

export function formatScenarioDateLabel(
  info: { year: number; season: Season; turn: number; scenario?: ScenarioRuntimeState },
  lang: Language
): string {
  const sc = info.scenario;
  if (sc && sc.turnUnit === 'month' && typeof sc.month === 'number') {
    const mStr = formatMonthName(sc.month, lang);
    const turnStr = sc.maxTurns ? `${info.turn}/${sc.maxTurns}` : `${info.turn}`;
    return lang === 'zh'
      ? `${info.year}年${mStr} · 第${turnStr}月`
      : `${mStr} ${info.year} AD · M${turnStr}`;
  }
  return lang === 'zh'
    ? `公元 ${info.year} 年${SEASON_ZH[info.season]} · 第 ${info.turn} 季`
    : `${info.year} AD · ${SEASON_EN[info.season]} · T${info.turn}`;
}

export function createInitialScenarioRuntime(scenario: ScenarioDefinition): ScenarioRuntimeState {
  const objectiveHoldStreak = {} as Record<PlayableFactionId, number>;
  const battlesWon = {} as Record<PlayableFactionId, number>;
  for (const fid of scenario.playableFactions) {
    objectiveHoldStreak[fid] = 0;
    battlesWon[fid] = 0;
  }
  return {
    scenarioId: scenario.id,
    mode: scenario.mode,
    turnUnit: scenario.turnUnit,
    ...(scenario.turnUnit === 'month' ? { month: scenario.startMonth ?? 1 } : {}),
    maxTurns: scenario.victory.maxTurns,
    objectiveHoldStreak,
    battlesWon,
    triggeredWaveIds: [],
    ...(scenario.initialFlags ? { flags: { ...scenario.initialFlags } } : {}),
  };
}

export interface ScenarioInitialWorld {
  scenario: ScenarioDefinition;
  factions: Record<PlayableFactionId, FactionState>;
  cities: Record<string, City>;
  generals: Record<string, General>;
  diplomacy: Record<string, DiplomacyRelation>;
}

/**
 * Builds the fresh starting factions, cities (pruned & overridden), generals, and diplomacy
 * for any registered scenario. Shared by game initialization, save hydration, and cover previews.
 */
export function buildScenarioInitialWorld(scenarioId?: string | null): ScenarioInitialWorld {
  const scenario = getScenarioDefinition(scenarioId);
  const baseFactions = createInitialFactions();
  const factions = {} as Record<PlayableFactionId, FactionState>;
  for (const fid of scenario.playableFactions) {
    factions[fid] = {
      ...baseFactions[fid],
      ...(scenario.factionOverrides?.[fid] ?? {}),
      id: fid,
    };
  }

  const allCities = createInitialCities();
  const activeSet = scenario.activeCityIds ? new Set(scenario.activeCityIds) : null;
  const cities: Record<string, City> = {};

  for (const [cid, city] of Object.entries(allCities)) {
    if (activeSet && !activeSet.has(cid)) continue;
    const override = scenario.cityOverrides?.[cid];
    const prunedNeighbors = activeSet
      ? city.neighbors.filter((nid) => activeSet.has(nid))
      : [...city.neighbors];
    cities[cid] = {
      ...city,
      ...(override ?? {}),
      id: cid,
      // Clear default capital flag for theater scenarios unless explicitly overridden
      isCapital: activeSet ? Boolean(override?.isCapital) : (override?.isCapital ?? city.isCapital),
      neighbors: prunedNeighbors,
    };
  }

  const generals: Record<string, General> = {};
  if (scenario.heroPlacements === null) {
    const all214Generals = createInitialGenerals();
    for (const [gid, gen] of Object.entries(all214Generals)) {
      generals[gid] = { ...gen, vendettaAgainst: [...gen.vendettaAgainst] };
    }
  } else {
    const masterCatalog = createMasterHeroCatalog();
    for (const [gid, placement] of Object.entries(scenario.heroPlacements)) {
      const base = masterCatalog[gid];
      if (!base) continue;
      generals[gid] = {
        ...base,
        faction: placement.faction,
        originalFaction: placement.faction,
        cityId: placement.cityId,
        status: placement.status ?? 'active',
        level: placement.level ?? base.level,
        loyalty: placement.loyalty ?? base.loyalty,
        woundedTurns: 0,
        skillCooldown: 0,
        vendettaAgainst: [],
      };
    }
  }

  const isClassicThree =
    scenario.playableFactions.length === 3 &&
    scenario.playableFactions.includes('wei') &&
    scenario.playableFactions.includes('shu') &&
    scenario.playableFactions.includes('wu');

  let diplomacy: Record<string, DiplomacyRelation>;
  if (isClassicThree) {
    const baseDiplomacy = createInitialDiplomacy();
    diplomacy = {};
    for (const [key, rel] of Object.entries(baseDiplomacy)) {
      const ov = scenario.diplomacyOverrides?.[key];
      diplomacy[key] = {
        ...rel,
        ...(ov ?? {}),
        pair: key,
        factions: [...rel.factions] as [PlayableFactionId, PlayableFactionId],
      };
    }
  } else {
    diplomacy = createDiplomacyForFactions(scenario.playableFactions, scenario.diplomacyOverrides);
  }

  return { scenario, factions, cities, generals, diplomacy };
}

/** Returns all hero IDs that can legitimately exist in a scenario (starting roster + wave arrivals). */
export function getScenarioAllowedHeroIds(scenarioId?: string | null): Set<string> | null {
  const scenario = getScenarioDefinition(scenarioId);
  if (scenario.heroPlacements === null) return null;
  const ids = new Set<string>(Object.keys(scenario.heroPlacements));
  for (const wave of scenario.reinforcementWaves) {
    for (const hid of wave.heroIds ?? []) {
      ids.add(hid);
    }
  }
  return ids;
}

/**
 * Returns the inactive cities from the 32-city catalog marked as neutral boundary clips so the
 * 2D PaintedAtlas and 3D WebGL terrain Voronoi cells stay historically bounded to the theater.
 */
export function getInactiveBorderCities(scenarioId?: string | null): City[] {
  const scenario = getScenarioDefinition(scenarioId);
  if (!scenario.activeCityIds) return [];
  const activeSet = new Set(scenario.activeCityIds);
  const allCities = createInitialCities();
  return Object.values(allCities)
    .filter((c) => !activeSet.has(c.id))
    .map((c) => ({ ...c, owner: 'neutral', troops: 0, neighbors: [] }));
}

export function getNextUpcomingWave(state: GameState): ScenarioReinforcementWave | null {
  const sc = state.scenario;
  if (!sc) return null;
  const def = getScenarioDefinition(sc.scenarioId);
  const triggered = new Set(sc.triggeredWaveIds);
  const upcoming = def.reinforcementWaves
    .filter((w) => !triggered.has(w.id) && w.triggerTurn > state.turn)
    .sort((a, b) => a.triggerTurn - b.triggerTurn);
  return upcoming[0] ?? null;
}

/**
 * Computes live scenario VP standings, objective control, hold streaks, and next reinforcement wave.
 * Deterministic tie-breaking: VP -> Objectives Held -> Cities Owned -> Total Troops -> Faction Order.
 */
export function computeScenarioScoreboard(state: GameState): ScenarioScoreboard {
  const def = getScenarioDefinition(state.scenario?.scenarioId);
  const weights = def.victory.vpWeights ?? {
    perCity: 2,
    perObjectiveCity: 5,
    perHeroCaptured: 2,
    perBattleWon: 1,
  };
  const objectiveSet = new Set(def.victory.objectiveCityIds);
  const streaks = state.scenario?.objectiveHoldStreak ?? ({} as Record<PlayableFactionId, number>);
  const wins = state.scenario?.battlesWon ?? ({} as Record<PlayableFactionId, number>);
  const activeFactions = getActiveFactionIds(state);

  const entries: ScenarioScoreEntry[] = activeFactions.map((fid) => {
    const ownedCities = Object.values(state.cities).filter((c) => c.owner === fid);
    const objectivesHeld = ownedCities.filter((c) => objectiveSet.has(c.id)).length;
    const regularCities = ownedCities.length - objectivesHeld;
    const prisonersHeld = Object.values(state.generals).filter(
      (g) => g.status === 'captured' && g.capturedBy === fid
    ).length;
    const battlesWon = wins[fid] ?? 0;
    const totalTroops = ownedCities.reduce((sum, c) => sum + c.troops, 0);
    const vp =
      objectivesHeld * weights.perObjectiveCity +
      regularCities * weights.perCity +
      prisonersHeld * weights.perHeroCaptured +
      battlesWon * weights.perBattleWon;

    return {
      faction: fid,
      vp,
      citiesOwned: ownedCities.length,
      objectivesHeld,
      holdStreak: streaks[fid] ?? 0,
      battlesWon,
      prisonersHeld,
      totalTroops,
      isEliminated: ownedCities.length === 0,
    };
  });

  const sorted = [...entries].sort((a, b) => {
    if (a.isEliminated !== b.isEliminated) return a.isEliminated ? 1 : -1;
    if (b.vp !== a.vp) return b.vp - a.vp;
    if (b.objectivesHeld !== a.objectivesHeld) return b.objectivesHeld - a.objectivesHeld;
    if (b.citiesOwned !== a.citiesOwned) return b.citiesOwned - a.citiesOwned;
    return b.totalTroops - a.totalTroops;
  });

  const maxTurns = state.scenario?.maxTurns ?? def.victory.maxTurns;
  const turnsRemaining = maxTurns !== null ? Math.max(0, maxTurns - state.turn) : null;

  return {
    entries: sorted,
    leader: sorted[0].faction,
    turnsRemaining,
    nextWave: getNextUpcomingWave(state),
  };
}

export function resolveScenarioStoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const def = getScenarioDefinition(state.scenario?.scenarioId);
  return def.resolveStoryEvent?.(state, choiceId) ?? null;
}

export type {
  ScenarioDefinition,
  ScenarioFeatureFlags,
  ScenarioHeroPlacement,
  ScenarioMapFocus,
  ScenarioReinforcementWave,
  ScenarioScoreboard,
  ScenarioScoreEntry,
  ScenarioStoryResolution,
  ScenarioVictoryConfig,
  ScenarioVpWeights,
} from './types.js';
