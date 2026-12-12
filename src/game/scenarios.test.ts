import { describe, expect, it } from 'vitest';
import type { GameState } from './types.js';
import {
  advanceSeason,
  canLaunchRiverStrike,
  checkVictoryState,
  createNewGame,
  getFactionIncome,
  performCharterSpecialty,
  performRecruitTroops,
  performResearchTech,
  resolveStoryEventChoice,
} from './engine.js';
import { getActiveFactionIds } from './factions.js';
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
  it('registers all six chronological scenarios cleanly across Grand Campaigns and Turning Point theaters', () => {
    const all = listScenarios();
    expect(all.map((s) => s.id)).toEqual([
      'coalition_190',
      'warlords_194',
      'guandu_200',
      'red_cliffs_208',
      'grand_214',
      'xiangfan_219',
    ]);
    const theaters = listScenarios('theater_campaign');
    expect(theaters).toHaveLength(3);
    const grands = listScenarios('grand_campaign');
    expect(grands).toHaveLength(3);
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

describe('Early-Stage Playable Zhuhous (190 AD Coalition, 194 AD Warlords, 200 AD Guandu)', () => {
  it('initializes Coalition Against Dong Zhuo (190 AD) with 12 joinable zhuhous, 66 pairwise diplomacy entries, and isolated early heroes', () => {
    const def = getScenarioDefinition('coalition_190');
    expect(def.playableFactions).toHaveLength(12);

    for (const fid of def.playableFactions) {
      const state = createNewGame(fid, undefined, { scenarioId: 'coalition_190' });
      expect(state.year).toBe(190);
      expect(getActiveFactionIds(state)).toEqual(def.playableFactions);
      expect(Object.keys(state.cities)).toHaveLength(32);
      // 12 choose 2 = 66 pairwise diplomacy entries
      expect(Object.keys(state.diplomacy)).toHaveLength(66);
      const owned = Object.values(state.cities).filter((c) => c.owner === fid);
      expect(owned.length, `${fid} should start with at least 1 city`).toBeGreaterThanOrEqual(1);
      const heroes = Object.values(state.generals).filter(
        (g) => g.faction === fid && g.status === 'active'
      );
      expect(heroes.length, `${fid} should start with at least 2 active officers`).toBeGreaterThanOrEqual(2);
    }

    // Verify early-era figures & new 190 AD zhuhous (Zhang Lu, Tao Qian, Kong Rong)
    const dongState = createNewGame('dong', undefined, { scenarioId: 'coalition_190' });
    expect(dongState.generals.dongzhuo?.faction).toBe('dong');
    expect(dongState.generals.lubu?.faction).toBe('dong');
    expect(dongState.generals.sunjian?.faction).toBe('wu');
    expect(dongState.factions.wu.rulerName.en).toBe('Sun Jian');
    expect(dongState.cities.hanzhong.owner).toBe('zhanglu');
    expect(dongState.generals.zhanglu?.faction).toBe('zhanglu');
    expect(dongState.generals.yanpu?.faction).toBe('zhanglu');
    expect(dongState.cities.xiapi.owner).toBe('taoqian');
    expect(dongState.generals.taoqian?.faction).toBe('taoqian');
    expect(dongState.generals.mizhu?.faction).toBe('taoqian');
    expect(dongState.cities.beihai.owner).toBe('kongrong');
    expect(dongState.generals.kongrong?.faction).toBe('kongrong');
    expect(dongState.generals.taishici?.faction).toBe('kongrong');

    const grand214 = createNewGame('wei');
    expect(grand214.generals.dongzhuo).toBeUndefined();
    expect(grand214.generals.yuanshao).toBeUndefined();
    expect(grand214.generals.sunjian).toBeUndefined();
    expect(grand214.generals.zhanglu).toBeUndefined();
    expect(grand214.generals.taoqian).toBeUndefined();
    expect(grand214.generals.kongrong).toBeUndefined();
    expect(getActiveFactionIds(grand214)).toEqual(['wei', 'shu', 'wu']);
  });

  it('initializes Age of Warlords (194 AD) with 10 zhuhous including Lü Bu, Sun Ce, and Zhang Lu, and saves/hydrates cleanly', () => {
    const lubuState = createNewGame('lubu', undefined, { scenarioId: 'warlords_194' });
    expect(lubuState.year).toBe(194);
    expect(getActiveFactionIds(lubuState)).toHaveLength(10);
    // 10 choose 2 = 45 pairwise diplomacy entries
    expect(Object.keys(lubuState.diplomacy)).toHaveLength(45);
    expect(lubuState.factions.lubu.bannerChar).toBe('吕');
    expect(lubuState.cities.puyang.owner).toBe('lubu');
    expect(lubuState.generals.lubu?.faction).toBe('lubu');
    expect(lubuState.generals.chengong?.faction).toBe('lubu');
    expect(lubuState.generals.gaoshun?.faction).toBe('lubu');
    expect(lubuState.factions.wu.rulerName.en).toBe('Sun Ce');
    expect(lubuState.generals.sunce?.faction).toBe('wu');
    expect(lubuState.cities.hanzhong.owner).toBe('zhanglu');
    expect(lubuState.cities.shangyong.owner).toBe('zhanglu');
    expect(lubuState.generals.zhanglu?.faction).toBe('zhanglu');
    expect(lubuState.generals.yanpu?.faction).toBe('zhanglu');
    expect(lubuState.generals.mizhu?.faction).toBe('shu');

    // Verify faction trait modifiers fire on early zhuhous
    expect(canLaunchRiverStrike(lubuState, 'liubiao')).toBe(true);
    expect(canLaunchRiverStrike(lubuState, 'lubu')).toBe(false);
    const yuanIncome = getFactionIncome(lubuState, 'yuan');
    expect(yuanIncome.gold).toBeGreaterThan(0);

    // Yuan Shao's +15% levy bonus raises more troops than baseline formula
    const yuanState = createNewGame('yuan', undefined, { scenarioId: 'warlords_194' });
    const beforeTroops = yuanState.cities.ye.troops;
    const afterLevy = performRecruitTroops(yuanState, 'yuan', 'ye', false);
    expect(afterLevy.cities.ye.troops).toBeGreaterThan(beforeTroops + 4000);

    // Grand Coalition triggers cleanly when >2 rivals survive and Divergence >= 60
    const highDiv: GameState = {
      ...lubuState,
      chrono: { ...lubuState.chrono, divergence: 65 },
    };
    const afterSeason = advanceSeason(highDiv, NO_RANDOM_EVENTS);
    expect(afterSeason.chrono.coalitionActive).toBe(true);

    // Save/hydrate round-trip for Zhang Lu in 194 AD (including Turn 4 Hanning King event)
    let zhangluState = createNewGame('zhanglu', undefined, { scenarioId: 'warlords_194' });
    const env = buildSaveEnvelope('slot-2', zhangluState, {
      selectedCityId: 'hanzhong',
      activeTab: 'city',
      sheetOpen: true,
    });
    expect(env.summary.playerFaction).toBe('zhanglu');
    expect(env.summary.scenarioId).toBe('warlords_194');
    const hydrated = validateAndHydrateSave(JSON.parse(JSON.stringify(env)));
    expect(hydrated.state.playerFaction).toBe('zhanglu');
    expect(getActiveFactionIds(hydrated.state)).toHaveLength(10);
    expect(hydrated.state.generals.yanpu?.faction).toBe('zhanglu');

    // Verify Zhang Lu's Turn 4 Hanning King / Charity Houses story event fires cleanly
    zhangluState = { ...zhangluState, turn: 3 };
    zhangluState = advanceSeason(zhangluState, NO_RANDOM_EVENTS);
    expect(zhangluState.activeEvent?.id).toBe('w194_imperial_seal');
    expect(zhangluState.activeEvent?.choices.some((c) => c.id === 'w194_zhanglu_charity_houses')).toBe(
      true
    );
    zhangluState = resolveStoryEventChoice(zhangluState, 'w194_zhanglu_charity_houses');
    expect(zhangluState.activeEvent).toBeNull();
  });

  it('runs Battle of Guandu (200 AD) theater with Yuan Shao, Cao Cao, and Liu Bei, Wuchao event, and heuristic AI', () => {
    let state = createNewGame('yuan', undefined, {
      scenarioId: 'guandu_200',
      startingTechs: ['stirrups'],
    });
    expect(state.year).toBe(200);
    expect(state.scenario?.month).toBe(2);
    expect(Object.keys(state.cities)).toHaveLength(8);
    expect(getActiveFactionIds(state)).toEqual(['yuan', 'wei', 'shu']);
    expect(state.chrono.unlockedTechs).toEqual(['stirrups']);

    // Turn 2 -> Baima clash event
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.activeEvent?.id).toBe('gd_baima_clash');
    state = resolveStoryEventChoice(state, 'gd_yuan_pair_twins');

    // Turn 3 -> Xiahou Dun & Jia Xu wave arrives for Wei
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.scenario?.triggeredWaveIds).toContain('gd_wave_wei_xiahoudun');
    expect(state.generals.jiaxu?.faction).toBe('wei');

    // Turn 4 -> Wuchao fire crisis for Yuan Shao
    state = advanceSeason(state, NO_RANDOM_EVENTS);
    expect(state.activeEvent?.id).toBe('gd_wuchao_fire');
    const beforeXuchang = state.cities.xuchang.troops;
    state = resolveStoryEventChoice(state, 'gd_yuan_ambush_wuchao');
    expect(state.cities.xuchang.troops).toBeLessThan(beforeXuchang);

    // Heuristic AI and prompt summary work cleanly for Yuan Shao
    const aiTurn = generateHeuristicAITurn(state, 'yuan', 'en');
    expect(aiTurn.action.cityId).toBeTruthy();
    const summary = summarizeGameStateForAI(state, 'en');
    expect(summary).toContain('Battle of Guandu');
    expect(summary).toContain('YUAN');
  });
});
