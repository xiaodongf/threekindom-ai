import { describe, expect, it } from 'vitest';
import type { GameState } from './types.js';
import {
  advanceSeason,
  checkVictoryState,
  createNewGame,
  performCharterSpecialty,
  performResearchTech,
  resolveStoryEventChoice,
} from './engine.js';
import {
  buildSaveEnvelope,
  validateAndHydrateGameState,
  validateAndHydrateSave,
} from './saveSystem.js';
import {
  DEFAULT_SCENARIO_ID,
  computeScenarioScoreboard,
  getInactiveBorderCities,
  getScenarioDefinition,
  listScenarios,
  seasonForMonth,
} from './scenarios/registry.js';
import { generateHeuristicAITurn } from '../../server/ai/providers/heuristic.js';
import { summarizeGameStateForAI } from '../../server/ai/prompts.js';

const NO_RANDOM_EVENTS = () => 0.99;

describe('Focused Theater Mini-Campaigns (Xiangfan 219 AD & Red Cliffs 208 AD)', () => {
  it('registers Grand Campaign and both Turning Point theater campaigns cleanly', () => {
    const all = listScenarios();
    expect(all.map((s) => s.id)).toEqual(['grand_214', 'xiangfan_219', 'red_cliffs_208']);
    const theaters = listScenarios('theater_campaign');
    expect(theaters).toHaveLength(2);
    expect(getScenarioDefinition(DEFAULT_SCENARIO_ID).mode).toBe('grand_campaign');
  });

  it('keeps Grand Campaign (grand_214) unchanged in cities, clock, and victory target', () => {
    const state = createNewGame('shu');
    expect(state.scenario?.scenarioId).toBe('grand_214');
    expect(state.scenario?.mode).toBe('grand_campaign');
    expect(Object.keys(state.cities)).toHaveLength(32);
    expect(state.year).toBe(214);
    expect(state.season).toBe('spring');
    expect(state.scenario?.maxTurns).toBeNull();
    expect(getInactiveBorderCities('grand_214')).toHaveLength(0);
  });

  it('initializes Xiangfan (219 AD) with 9 pruned cities, curated heroes, and chosen Chrono-Loadout', () => {
    const state = createNewGame('shu', undefined, {
      scenarioId: 'xiangfan_219',
      startingTechs: ['gunpowder'],
    });
    const cityIds = new Set(Object.keys(state.cities));
    expect(cityIds.size).toBe(9);
    // Every neighbor link must stay strictly inside the 9-city theater
    for (const city of Object.values(state.cities)) {
      for (const nid of city.neighbors) {
        expect(cityIds.has(nid)).toBe(true);
      }
      expect(city.neighbors.length).toBeGreaterThan(0);
    }
    // Inactive border cities complement the 32-city catalog for Voronoi clipping
    expect(getInactiveBorderCities('xiangfan_219')).toHaveLength(23);

    expect(state.year).toBe(219);
    expect(state.scenario?.month).toBe(7);
    expect(state.scenario?.maxTurns).toBe(12);
    expect(state.actionPoints).toBe(3);
    expect(state.chrono.unlockedTechs).toEqual(['gunpowder']);
    expect(state.generals.guanyu?.cityId).toBe('jiangling');
    expect(state.generals.caoren?.cityId).toBe('xiangyang');
    expect(state.generals.lumeng?.cityId).toBe('jiangxia');
    expect(state.generals.xuhuang).toBeUndefined(); // Arrives in Month 4 wave

    // Slow grand-campaign research & specialties are disabled in theater mode
    const afterTech = performResearchTech(
      { ...state, chrono: { ...state.chrono, innovationPoints: 99 } },
      'spyglass'
    );
    expect(afterTech.chrono.unlockedTechs).toEqual(['gunpowder']);
    const afterSpec = performCharterSpecialty(state, 'shu', 'jiangling', 'armory', true);
    expect(afterSpec.cities.jiangling.specialty).toBeUndefined();
  });

  it('advances monthly calendar across year rollover, spawns reinforcement waves (with fallback), and triggers turning-point events', () => {
    let state = createNewGame('shu', undefined, {
      scenarioId: 'xiangfan_219',
      startingTechs: ['spyglass'],
    });
    // Month 1 (Jul 219) -> Month 2 (Aug 219): triggers Han River Flood event
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.turn).toBe(2);
    expect(state.year).toBe(219);
    expect(state.scenario?.month).toBe(8);
    expect(state.season).toBe(seasonForMonth(8));
    expect(state.activeEvent?.id).toBe('xf_han_flood');

    const wanTroopsBeforeFlood = state.cities.wan.troops;
    state = resolveStoryEventChoice(state, 'xf_shu_unleash_flood');
    expect(state.activeEvent).toBeNull();
    expect(state.cities.wan.troops).toBeLessThan(wanTroopsBeforeFlood);

    // Month 2 -> Month 3 (Sep 219): Wei Yu Jin wave arrives at Wan (+6000)
    const wanBeforeWave3 = state.cities.wan.troops;
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.turn).toBe(3);
    expect(state.scenario?.month).toBe(9);
    expect(state.scenario?.triggeredWaveIds).toContain('xf_wave_yujin');
    expect(state.cities.wan.troops).toBeGreaterThanOrEqual(wanBeforeWave3 + 5000);

    // Capture Wan so Month 4 Xu Huang wave tests fallback to Xiangyang!
    state = {
      ...state,
      cities: {
        ...state.cities,
        wan: { ...state.cities.wan, owner: 'shu' },
      },
    };
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.turn).toBe(4);
    expect(state.scenario?.triggeredWaveIds).toContain('xf_wave_xuhuang');
    expect(state.generals.xuhuang?.cityId).toBe('xiangyang');
    expect(state.generals.xuhuang?.faction).toBe('wei');
    expect(state.activeEvent?.id).toBe('xf_white_robe');
    state = resolveStoryEventChoice(state, 'xf_shu_guard_watchtowers');

    // Advance across Dec 219 -> Jan 220 year rollover (Month 6 -> Month 7)
    state = advanceSeason(state, NO_RANDOM_EVENTS); // Turn 5 (Nov 219)
    state = advanceSeason(state, NO_RANDOM_EVENTS); // Turn 6 (Dec 219)
    expect(state.year).toBe(219);
    expect(state.scenario?.month).toBe(12);
    if (state.activeEvent) {
      state = resolveStoryEventChoice(state, state.activeEvent.choices[0].id);
    }
    state = advanceSeason(state, NO_RANDOM_EVENTS); // Turn 7 (Jan 220)
    expect(state.year).toBe(220);
    expect(state.scenario?.month).toBe(1);
    expect(state.season).toBe('winter');
  });

  it('awards immediate victory on 3-stronghold sweep and on 3-turn hold streak', () => {
    const base = createNewGame('shu', undefined, { scenarioId: 'xiangfan_219' });

    // Sweep all 3 objective strongholds (xiangyang, jiangling, jiangxia)
    const swept = checkVictoryState({
      ...base,
      cities: {
        ...base.cities,
        xiangyang: { ...base.cities.xiangyang, owner: 'shu' },
        jiangling: { ...base.cities.jiangling, owner: 'shu' },
        jiangxia: { ...base.cities.jiangxia, owner: 'shu' },
      },
    });
    expect(swept.winner).toBe('shu');
    expect(swept.scenario?.victoryReason).toBe('objective_sweep');

    // Hold 2 of 3 objective strongholds for 3 consecutive turns
    let holding: GameState = {
      ...base,
      cities: {
        ...base.cities,
        xiangyang: { ...base.cities.xiangyang, owner: 'shu' as const },
        jiangling: { ...base.cities.jiangling, owner: 'shu' as const },
      },
    };
    holding = advanceSeason(holding, NO_RANDOM_EVENTS);
    expect(holding.scenario?.objectiveHoldStreak.shu).toBe(1);
    expect(holding.winner).toBeNull();
    if (holding.activeEvent) holding = resolveStoryEventChoice(holding, holding.activeEvent.choices[0].id);

    holding = advanceSeason(holding, NO_RANDOM_EVENTS);
    expect(holding.scenario?.objectiveHoldStreak.shu).toBe(2);
    expect(holding.winner).toBeNull();

    holding = advanceSeason(holding, NO_RANDOM_EVENTS);
    expect(holding.scenario?.objectiveHoldStreak.shu).toBe(3);
    expect(holding.winner).toBe('shu');
    expect(holding.scenario?.victoryReason).toBe('objective_hold');
  });

  it('resolves Red Cliffs (208 AD) chained-fleet butterfly effect and turn-limit VP tiebreaker cleanly', () => {
    let state = createNewGame('wei', undefined, {
      scenarioId: 'red_cliffs_208',
      startingTechs: ['steamship'],
    });
    expect(Object.keys(state.cities)).toHaveLength(8);
    expect(state.diplomacy['shu-wu'].status).toBe('allied');
    expect(state.chrono.unlockedTechs).toEqual(['steamship']);

    // Turn 2: Wei breaks the iron chains!
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.activeEvent?.id).toBe('rc_chained_fleet');
    state = resolveStoryEventChoice(state, 'rc_wei_break_chains');
    expect(state.scenario?.flags?.weiUnchained).toBe(true);

    // Turn 4: Southeast Wind arrives with the alternate "unchained" branch!
    state = advanceSeason(state, NO_RANDOM_EVENTS); // Turn 3
    state = advanceSeason(state, NO_RANDOM_EVENTS); // Turn 4
    expect(state.activeEvent?.id).toBe('rc_east_wind');
    expect(state.activeEvent?.choices.some((c) => c.id === 'rc_wei_counter_ambush')).toBe(true);
    state = resolveStoryEventChoice(state, 'rc_wei_counter_ambush');

    // Fast-forward to Turn 10 and finish Turn 10 -> resolves by Strategic VP without exceeding turn 10
    state = { ...state, turn: 10, activeEvent: null };
    const ended = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(ended.turn).toBe(10);
    expect(ended.winner).toBe(computeScenarioScoreboard(ended).leader);
    expect(ended.scenario?.victoryReason).toBe('turn_limit_vp');
  });

  it('saves and hydrates theater scenarios without re-injecting excluded cities, while keeping legacy saves compatible', () => {
    let state = createNewGame('shu', undefined, {
      scenarioId: 'xiangfan_219',
      startingTechs: ['medicine'],
    });
    // Advance to Month 4 so Xu Huang wave hero exists in generals
    for (let i = 0; i < 3; i++) {
      state = advanceSeason(state, NO_RANDOM_EVENTS);
      if (state.activeEvent) {
        state = resolveStoryEventChoice(state, state.activeEvent.choices[0].id);
      }
    }
    expect(state.generals.xuhuang).toBeDefined();

    const env = buildSaveEnvelope('slot-1', state, {
      selectedCityId: 'jiangling',
      activeTab: 'city',
      sheetOpen: true,
    });
    expect(env.summary.scenarioId).toBe('xiangfan_219');
    expect(env.summary.mode).toBe('theater_campaign');
    expect(env.summary.totalCities).toBe(9);
    expect(env.summary.maxTurns).toBe(12);

    const hydrated = validateAndHydrateSave(JSON.parse(JSON.stringify(env)));
    expect(Object.keys(hydrated.state.cities)).toHaveLength(9);
    expect(hydrated.state.cities.chengdu).toBeUndefined();
    expect(hydrated.state.generals.xuhuang?.faction).toBe('wei');
    expect(hydrated.state.scenario?.scenarioId).toBe('xiangfan_219');
    expect(hydrated.state.scenario?.triggeredWaveIds).toContain('xf_wave_xuhuang');

    // Legacy save (missing `scenario`) hydrates cleanly as grand_214 with all 32 cities
    const grand = createNewGame('wei');
    const legacyRaw = JSON.parse(JSON.stringify(grand));
    delete legacyRaw.scenario;
    const hydratedLegacy = validateAndHydrateGameState(legacyRaw);
    expect(Object.keys(hydratedLegacy.cities)).toHaveLength(32);
    expect(hydratedLegacy.scenario?.scenarioId).toBe('grand_214');
  });

  it('guides heuristic AI and LLM prompts toward objective strongholds and skips slow economy in late theater turns', () => {
    let state = createNewGame('shu', undefined, { scenarioId: 'xiangfan_219' });
    // Put Wei on Turn 9 of 12 with high gold & low farming — AI must NOT waste turns on farm/trade/specialize!
    state = {
      ...state,
      turn: 9,
      factions: {
        ...state.factions,
        wei: { ...state.factions.wei, gold: 1200, food: 1200 },
      },
      cities: {
        ...state.cities,
        wan: { ...state.cities.wan, troops: 4200, farming: 1, trade: 1, defense: 5, drill: 75 },
        xiangyang: { ...state.cities.xiangyang, troops: 4200, farming: 1, trade: 1, defense: 5, drill: 75 },
      },
    };
    const decision = generateHeuristicAITurn(state, 'wei', 'en');
    expect(['farm', 'trade', 'specialize']).not.toContain(decision.action.type);
    expect(['recruit', 'drill', 'attack', 'raid', 'bombard', 'reinforce', 'fortify']).toContain(
      decision.action.type
    );

    const promptText = summarizeGameStateForAI(state, 'en');
    expect(promptText).toContain('Battle of Xiangfan');
    expect(promptText).toContain('Key Objective Strongholds');
    expect(promptText).toContain('3 turns remaining out of 12');
    expect(promptText).not.toContain('holds 22 unifies');
  });
});
