import type { GameState, LocalizedText, StoryEvent } from '../types.js';
import type { ScenarioDefinition, ScenarioStoryResolution } from './types.js';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickGuandu200StoryEvent(state: GameState): StoryEvent | null {
  if (state.activeEvent) return null;
  const { turn, playerFaction, chrono } = state;

  // Turn 2 (Mar 200 AD): Baima & Yanjin Vanguard Clash
  if (turn === 2 && !chrono.triggeredEventIds.includes('gd_baima_clash')) {
    if (playerFaction === 'yuan') {
      return {
        id: 'gd_baima_clash',
        kind: 'fated_crisis',
        heroId: 'yanliang',
        title: {
          en: 'Chrono-Alert: Baima Slope Ambush (白马坡预警)!',
          zh: '先知预警：白马坡孤军危局！',
        },
        subtitle: {
          en: 'Mar 200 AD · Opening Clash on the Yellow River',
          zh: '建安五年三月 · 官渡前哨战',
        },
        body: {
          en: 'Yan Liang has crossed the Yellow River to besiege Baima alone! Your history notes flash red: Ju Shou warned against isolating him, and Cao Cao’s lightning cavalry relief will catch Yan Liang off guard!',
          zh: '颜良单军渡河猛攻白马！你深知史书凶险：颜良孤军冒进将遭曹军精骑骤袭阵亡！',
        },
        choices: [
          {
            id: 'gd_yuan_pair_twins',
            label: { en: 'Dispatch Wen Chou & Tian Feng to Support Yan Liang (-140 Gold)', zh: '急令文丑、田丰协同接应（耗 140 金）' },
            desc: {
              en: 'Prevent Baima disaster! +2,200 elite Hebei cavalry at Puyang/Ye, +10 Trust, +12% Divergence.',
              zh: '破解白马之危！河北主力增兵 2,200、主公信任 +10、历史偏移 +12%。',
            },
            goldCost: 140,
          },
          {
            id: 'gd_yuan_press_forward',
            label: { en: 'Order an All-Out River Crossing Anyway', zh: '倚仗兵多将广，强渡黄河施压' },
            desc: {
              en: '+2,800 troops at Ye, but Yan Liang’s vanguard loses 1,400 men in the skirmish.',
              zh: '邺城大举征调 +2,800 兵，然前锋激战折损 1,400。',
            },
          },
        ],
      };
    }

    return {
      id: 'gd_baima_clash',
      kind: 'fated_crisis',
      heroId: playerFaction === 'wei' ? 'zhangliao' : 'liubei',
      title: {
        en: 'Lightning Strike at Baima & Yanjin (白马延津破敌)',
        zh: '白马延津：奇兵斩将夺先机',
      },
      subtitle: {
        en: 'Mar 200 AD · Countering Yuan Shao’s Massive Host',
        zh: '建安五年三月 · 以弱抗强之战',
      },
      body: {
        en: 'Yuan Shao’s colossal northern host outnumbers the south three to one, yet his forward commanders Yan Liang and Wen Chou push ahead rashly across the Yellow River!',
        zh: '袁绍十万大军压境，然其先锋颜良、文丑孤军渡河轻进——正是以奇兵挫其锐气之良机！',
      },
      choices: [
        {
          id: 'gd_south_lightning_raid',
          label: { en: 'Launch a Feint & Lightning Counter-Charge (-140 Gold)', zh: '声东击西，精骑骤袭先锋（耗 140 金）' },
          desc: {
            en: 'Yuan Shao’s Puyang/Ye vanguard loses 2,600 troops; your frontline gains +12 Drill & +10 Trust!',
            zh: '重创袁军先锋 2,600 人，我军前线练度 +12、主公信任 +10！',
          },
          goldCost: 140,
        },
        {
          id: 'gd_south_fortify_lines',
          label: { en: 'Dig Trenches & Stockpile Grain Behind the Walls', zh: '深沟高垒，稳固粮草防线' },
          desc: {
            en: '+2,200 troops & +300 Food at your primary stronghold.',
            zh: '核心大营增兵 2,200、补粮 300。',
          },
        },
      ],
    };
  }

  // Turn 4 (May 200 AD): The Burning of Wuchao Granaries!
  if (turn === 4 && !chrono.triggeredEventIds.includes('gd_wuchao_fire')) {
    if (playerFaction === 'yuan') {
      return {
        id: 'gd_wuchao_fire',
        kind: 'fated_crisis',
        heroId: 'tianfeng',
        title: {
          en: 'Chrono-Alert: Xu You’s Betrayal & Wuchao Granaries! (乌巢烧粮预警)',
          zh: '先知预警：许攸叛投、乌巢粮草危矣！',
        },
        subtitle: {
          en: 'May 200 AD · The Decisive Turning Point of Guandu',
          zh: '建安五年五月 · 官渡生死转折',
        },
        body: {
          en: 'Strategist Xu You has slipped out of camp to reveal the location of your lightly guarded Wuchao supply depot to Cao Cao! If Cao Cao burns Wuchao tonight, Hebei’s entire northern host will starve and collapse!',
          zh: '谋士许攸怀恨叛逃曹营，已将乌巢屯粮重地尽数泄密！若今夜遭曹操奇袭焚毁粮草，河北十万大军将瞬间崩盘！',
        },
        choices: [
          {
            id: 'gd_yuan_ambush_wuchao',
            label: { en: 'Reinforce Wuchao & Spring a Counter-Ambush! (-180 Gold)', zh: '急援乌巢设伏，反歼曹军劫粮奇兵！（耗 180 金）' },
            desc: {
              en: 'Rewrite Guandu! Cao Cao’s frontline loses 3,000 troops, Yuan gains +14 Trust & +18% Divergence!',
              zh: '彻底改写官渡之战！反创曹军精锐 3,000，主公信任 +14、历史偏移 +18%！',
            },
            goldCost: 180,
          },
          {
            id: 'gd_yuan_disperse_grain',
            label: { en: 'Disperse Supplies & March Straight on Xuchang', zh: '分散粮草、全军强攻许昌' },
            desc: {
              en: '+2,400 troops & +280 Food at Ye/Puyang, though raiders still burn minor stores.',
              zh: '邺城/濮阳增兵 2,400、补粮 280，稳住大局。',
            },
          },
        ],
      };
    }

    return {
      id: 'gd_wuchao_fire',
      kind: 'fated_crisis',
      heroId: playerFaction === 'wei' ? 'caocao' : 'zhaoyun',
      title: {
        en: 'Midnight Gamble: Raid the Wuchao Granaries! (夜袭乌巢)',
        zh: '官渡绝杀：夜袭乌巢焚粮！',
      },
      subtitle: {
        en: 'May 200 AD · The Night That Decided Northern China',
        zh: '建安五年五月 · 决胜中原之夜',
      },
      body: {
        en: 'Defector Xu You reveals that Yuan Shao’s entire war chest of grain sits lightly guarded at Wuchao under drunken Chunyu Qiong! Leading five thousand disguised riders tonight can shatter Hebei in one stroke!',
        zh: '许攸来降献密策：袁军全部军粮皆囤于乌巢，守将淳于琼嗜酒懈怠！今夜亲率五千精骑伪装袁军旗号纵火焚粮，可一战定乾坤！',
      },
      choices: [
        {
          id: 'gd_raid_wuchao',
          label: { en: 'Burn Wuchao Granaries Tonight! (-160 Gold)', zh: '亲率奇兵夜袭乌巢，火焚袁粮！（耗 160 金）' },
          desc: {
            en: 'Devastates Yuan Shao! Puyang/Ye loses 4,000 troops & -1 Wall, +14 Trust!',
            zh: '火烧乌巢大获全胜！袁军重镇暴损 4,000 兵且城防 -1，主公信任 +14！',
          },
          goldCost: 160,
        },
        {
          id: 'gd_capture_wuchao_grain',
          label: { en: 'Seize the Supply Convoys for Your Own Army', zh: '截获乌巢粮车充作己用' },
          desc: {
            en: 'Yuan Shao loses 2,000 troops; you capture +350 Gold & +450 Food!',
            zh: '斩杀袁军 2,000，并缴获军饷 +350 金、军粮 +450！',
          },
        },
      ],
    };
  }

  return null;
}

function resolveGuandu200StoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const player = state.playerFaction;
  const factions = { ...state.factions };
  const cities = { ...state.cities };
  const chrono = { ...state.chrono };

  const adjustCity = (id: string, fn: (c: (typeof cities)[string]) => (typeof cities)[string]) => {
    if (cities[id]) cities[id] = fn(cities[id]);
  };
  const firstOwned = (fid: 'yuan' | 'wei' | 'shu', preferred: string[]): string | undefined =>
    preferred.find((id) => cities[id]?.owner === fid) ??
    Object.values(cities).find((c) => c.owner === fid)?.id;

  let logText: LocalizedText | null = null;

  switch (choiceId) {
    case 'gd_yuan_pair_twins': {
      const cost = Math.min(factions.yuan.gold, 140);
      factions.yuan = { ...factions.yuan, gold: factions.yuan.gold - cost };
      const target = firstOwned('yuan', ['puyang', 'ye']);
      if (target) adjustCity(target, (c) => ({ ...c, troops: c.troops + 2200, drill: clamp(c.drill + 10, 0, 100) }));
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 12, 0, 100);
      logText = {
        en: 'Wen Chou & Tian Feng reinforced Baima in time! Yuan Shao’s vanguard held firm (+2,200 troops, +12% Divergence)!',
        zh: '文丑、田丰及时驰援白马，颜良安然破敌！（增兵 2,200、历史偏移 +12%）！',
      };
      break;
    }
    case 'gd_yuan_press_forward': {
      const yeId = firstOwned('yuan', ['ye', 'jinyang']);
      if (yeId) adjustCity(yeId, (c) => ({ ...c, troops: c.troops + 2800 }));
      const frontId = firstOwned('yuan', ['puyang', 'beihai']);
      if (frontId && frontId !== yeId) adjustCity(frontId, (c) => ({ ...c, troops: Math.max(2000, c.troops - 1400) }));
      logText = {
        en: 'Massive Hebei levies marched south (+2,800 at Ye), though the forward clash cost 1,400 vanguard riders.',
        zh: '邺城大举增兵 2,800，然白马前锋激战折损 1,400。',
      };
      break;
    }
    case 'gd_south_lightning_raid': {
      const cost = Math.min(factions[player].gold, 140);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      const yuanFront = firstOwned('yuan', ['puyang', 'ye']);
      if (yuanFront) adjustCity(yuanFront, (c) => ({ ...c, troops: Math.max(2000, c.troops - 2600) }));
      const myFront = firstOwned(player as 'wei' | 'shu', player === 'wei' ? ['xuchang', 'luoyang'] : ['xiapi', 'wan']);
      if (myFront) adjustCity(myFront, (c) => ({ ...c, drill: clamp(c.drill + 12, 0, 100) }));
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Lightning cavalry shattered Yuan Shao’s Baima vanguard (-2,600 Yuan troops, +12 Drill)!',
        zh: '白马奇袭大捷！斩破袁军先锋 2,600，全军士气练度 +12！',
      };
      break;
    }
    case 'gd_south_fortify_lines': {
      const myFront = firstOwned(player as 'wei' | 'shu', player === 'wei' ? ['xuchang', 'luoyang'] : ['xiapi', 'wan']);
      if (myFront) adjustCity(myFront, (c) => ({ ...c, troops: c.troops + 2200 }));
      factions[player] = { ...factions[player], food: factions[player].food + 300 };
      logText = {
        en: 'Fortified Guandu trenches and stockpiled rations (+2,200 troops, +300 Food).',
        zh: '深沟高垒囤粮备战（增兵 2,200、补粮 300）。',
      };
      break;
    }
    case 'gd_yuan_ambush_wuchao': {
      const cost = Math.min(factions.yuan.gold, 180);
      factions.yuan = { ...factions.yuan, gold: factions.yuan.gold - cost };
      const weiFront = firstOwned('wei', ['xuchang', 'luoyang']);
      if (weiFront) adjustCity(weiFront, (c) => ({ ...c, troops: Math.max(2000, c.troops - 3000) }));
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 18, 0, 100);
      logText = {
        en: 'REWRITTEN HISTORY! Yuan Shao ambushed Cao Cao’s Wuchao raiders in the dark (-3,000 Wei troops, +18% Divergence)!',
        zh: '惊天改命！袁绍依策于乌巢反设天罗地网，重创曹军劫粮精骑 3,000（历史偏移 +18%）！',
      };
      break;
    }
    case 'gd_yuan_disperse_grain': {
      const base = firstOwned('yuan', ['puyang', 'ye']);
      if (base) adjustCity(base, (c) => ({ ...c, troops: c.troops + 2400 }));
      factions.yuan = { ...factions.yuan, food: factions.yuan.food + 280 };
      logText = {
        en: 'Dispersed northern grain depots safely (+2,400 troops, +280 Food).',
        zh: '分屯粮草安然无虞，前线增兵 2,400、补粮 280！',
      };
      break;
    }
    case 'gd_raid_wuchao': {
      const cost = Math.min(factions[player].gold, 160);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      const yuanBase = firstOwned('yuan', ['puyang', 'ye']);
      if (yuanBase) {
        adjustCity(yuanBase, (c) => ({
          ...c,
          troops: Math.max(2000, c.troops - 4000),
          defense: Math.max(1, c.defense - 1),
          wallScar: 2,
        }));
      }
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      logText = {
        en: 'FIRE AT WUCHAO! Disguised riders torched Yuan Shao’s granaries (-4,000 Yuan troops, -1 Wall, +14 Trust)!',
        zh: '火烧乌巢！奇兵夜焚袁绍粮仓，袁军暴损 4,000 且城防 -1，主公信任 +14！',
      };
      break;
    }
    case 'gd_capture_wuchao_grain': {
      const yuanBase = firstOwned('yuan', ['puyang', 'ye']);
      if (yuanBase) adjustCity(yuanBase, (c) => ({ ...c, troops: Math.max(2000, c.troops - 2000) }));
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 350,
        food: factions[player].food + 450,
      };
      logText = {
        en: 'Intercepted Yuan Shao’s grain convoys (-2,000 Yuan troops; captured +350 Gold & +450 Food)!',
        zh: '奇袭劫获乌巢粮车（袁军损 2,000，缴获金 350、粮 450）！',
      };
      break;
    }
    default:
      return null;
  }

  return {
    state: {
      ...state,
      factions,
      cities,
      chrono: {
        ...chrono,
        triggeredEventIds: [...chrono.triggeredEventIds, state.activeEvent?.id ?? choiceId],
      },
      activeEvent: null,
    },
    logText,
  };
}

export const GUANDU_200_SCENARIO: ScenarioDefinition = {
  id: 'guandu_200',
  mode: 'theater_campaign',
  title: {
    en: 'Battle of Guandu (200 AD)',
    zh: '官渡之战 · 决战中原（200年）',
  },
  shortTitle: {
    en: '200 · Guandu',
    zh: '200 · 官渡之战',
  },
  subtitle: {
    en: '8-city Northern Plains theater · 10 monthly turns · Yuan Shao’s Hebei juggernaut vs. Cao Cao & Liu Bei!',
    zh: '八城中原战区 · 十月决战 · 袁绍十万铁骑南下，曹操以弱胜强还是刘备奇袭许都？',
  },
  eraLabel: {
    en: 'Feb 200 AD · Battle of Guandu',
    zh: '建安五年二月 · 官渡决战',
  },
  briefing: {
    en: 'Yuan Shao leads the supreme army of Hebei south across the Yellow River to crush Cao Cao, while Liu Bei threatens Cao’s eastern flank from Xuzhou! Seize 2 of 3 northern strongholds (Ye, Puyang, Xuchang) for 3 consecutive months, sweep all 3, or lead in VP after Month 10!',
    zh: '袁绍统河北十万大军压境黄河，曹操兵微粮寡死守官渡，刘备则于徐州虎视许昌侧翼！连据三大要塞（邺城、濮阳、许昌）中之二满 3 回合、尽夺三城，或第 10 月积分居首者胜！',
  },
  historicalOutcome: {
    en: 'Historically, Cao Cao’s desperate midnight fire raid on Yuan Shao’s Wuchao granaries shattered Hebei’s host and paved the road for northern unification.',
    zh: '史实中曹操亲率奇兵夜袭乌巢烧毁袁军粮草，以少胜多大破袁绍，自此奠定曹魏统一北方之基。',
  },
  estimatedMinutes: [45, 90],
  recommendedPlayers: {
    en: '1–3 Players · Northern Theater (~45–90 min)',
    zh: '1–3 人中原决战 · 约 45–90 分钟',
  },
  startYear: 200,
  startMonth: 2,
  startSeason: 'spring',
  turnUnit: 'month',
  playableFactions: ['yuan', 'wei', 'shu'],
  activeCityIds: ['ye', 'jinyang', 'beihai', 'puyang', 'luoyang', 'xuchang', 'xiapi', 'wan'],
  coverRulerIds: {
    yuan: 'yuanshao',
    wei: 'caocao',
    shu: 'liubei',
  },
  cityOverrides: {
    ye: { owner: 'yuan', troops: 17500, defense: 4, farming: 4, trade: 4, drill: 74, support: 74, isCapital: true },
    jinyang: { owner: 'yuan', troops: 9500, defense: 3, farming: 2, trade: 2, drill: 68, support: 70 },
    beihai: { owner: 'yuan', troops: 11500, defense: 2, farming: 2, trade: 2, drill: 70, support: 68 },
    puyang: { owner: 'neutral', troops: 6500, defense: 3, farming: 3, trade: 3, drill: 62, support: 64 },
    xuchang: { owner: 'wei', troops: 14000, defense: 4, farming: 4, trade: 4, drill: 80, support: 76, isCapital: true },
    luoyang: { owner: 'wei', troops: 9500, defense: 4, farming: 3, trade: 3, drill: 74, support: 70 },
    wan: { owner: 'neutral', troops: 5500, defense: 3, farming: 3, trade: 3, drill: 56, support: 62 },
    xiapi: { owner: 'shu', troops: 12000, defense: 4, farming: 3, trade: 3, drill: 78, support: 80, isCapital: true },
  },
  factionOverrides: {
    yuan: { gold: 1260, food: 1420, difficulty: 'normal' },
    wei: {
      advisorName: { en: 'Guo Jia', zh: '郭嘉' },
      advisorTitle: { en: 'Prodigy Strategist', zh: '鬼才军师' },
      gold: 960,
      food: 980,
      difficulty: 'challenging',
    },
    shu: {
      name: { en: 'Liu Bei of Xuzhou', zh: '徐州刘备' },
      shortName: { en: 'Liu Bei', zh: '刘' },
      rulerTitle: { en: 'Imperial Uncle · Rebel of Xuzhou', zh: '左将军 · 讨曹义师' },
      advisorName: { en: 'Guan Yu', zh: '关羽' },
      advisorTitle: { en: 'Vanguard Commander', zh: '义弟统帅' },
      gold: 880,
      food: 960,
      difficulty: 'hard',
    },
  },
  heroPlacements: {
    // Yuan Shao
    yuanshao: { faction: 'yuan', cityId: 'ye', status: 'active', level: 4, loyalty: 100 },
    tianfeng: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 90 },
    zhenji: { faction: 'yuan', cityId: 'ye', status: 'active', level: 2, loyalty: 92 },
    yanliang: { faction: 'yuan', cityId: 'ye', status: 'active', level: 4, loyalty: 96 },
    wenchou: { faction: 'yuan', cityId: 'beihai', status: 'active', level: 4, loyalty: 96 },
    zhanghe: { faction: 'yuan', cityId: 'jinyang', status: 'active', level: 3, loyalty: 88 },
    // Cao Cao
    caocao: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 4, loyalty: 100 },
    guojia: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 4, loyalty: 100 },
    zhangliao: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 94 },
    xuchu: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 98 },
    xuhuang: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 3, loyalty: 94 },
    caoren: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 3, loyalty: 98 },
    yujin: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 94 },
    // Liu Bei
    liubei: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 3, loyalty: 100 },
    guanyu: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 4, loyalty: 100 },
    zhangfei: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 4, loyalty: 100 },
    zhaoyun: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 3, loyalty: 98 },
    liaohua: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 2, loyalty: 92 },
  },
  diplomacyOverrides: {
    'wei-yuan': { score: -92, status: 'war', truceTurnsLeft: 0 },
    'shu-wei': { score: -85, status: 'war', truceTurnsLeft: 0 },
    'shu-yuan': { score: 55, status: 'allied', truceTurnsLeft: 3 },
  },
  fixedActionPoints: 3,
  mapFocus: {
    centerX: 615,
    centerY: 180,
    defaultZoom: 1.75,
    bounds: { minX: 430, maxX: 830, minY: 25, maxY: 330 },
  },
  victory: {
    maxTurns: 10,
    cityCountTarget: null,
    objectiveCityIds: ['ye', 'puyang', 'xuchang'],
    sweepAllObjectivesToWin: true,
    holdObjectivesToWin: {
      requiredCount: 2,
      consecutiveTurns: 3,
    },
    vpWeights: {
      perCity: 2,
      perObjectiveCity: 5,
      perHeroCaptured: 2,
      perBattleWon: 1,
    },
    summary: {
      en: 'Hold all 3 northern strongholds (Ye, Puyang, Xuchang), hold 2 of 3 for 3 months, or lead in VP after Month 10.',
      zh: '尽据三大中原重镇（邺城、濮阳、许昌），或连据其中二城满 3 回合，或第 10 月积分第一即胜。',
    },
  },
  features: {
    enableTechResearch: false,
    enableCitySpecialties: false,
    enableWanderingHeroes: false,
    enableGrandCoalition: false,
    startingLoadoutChoices: ['stirrups', 'spyglass', 'gunpowder'],
    startingLoadoutPickCount: 1,
  },
  reinforcementWaves: [
    {
      id: 'gd_wave_wei_xiahoudun',
      triggerTurn: 3,
      faction: 'wei',
      cityId: 'luoyang',
      fallbackCityIds: ['xuchang'],
      troops: 6000,
      goldBonus: 220,
      heroIds: ['xiahoudun', 'jiaxu'],
      headline: { en: 'Xiahou Dun & Jia Xu Reinforce Luoyang!', zh: '夏侯惇、贾诩率精骑驰援洛阳！' },
      description: {
        en: 'Xiahou Dun & newly joined strategist Jia Xu bolster Wei’s western flank (+6,000 troops, +220 Gold).',
        zh: '夏侯惇与新归附的毒士贾诩统六千精兵抵达洛阳助战！',
      },
    },
    {
      id: 'gd_wave_yuan_qingzhou',
      triggerTurn: 4,
      faction: 'yuan',
      cityId: 'beihai',
      fallbackCityIds: ['ye', 'puyang'],
      troops: 6500,
      foodBonus: 320,
      headline: { en: 'Qingzhou Reserves March South for Yuan Shao!', zh: '袁谭率青州援军南下助战袁绍！' },
      description: {
        en: '6,500 fresh northern levies and supply trains arrive from Qingzhou (+320 Food).',
        zh: '青州六千五百劲卒携三百二十军粮抵达北海前线！',
      },
    },
    {
      id: 'gd_wave_shu_runan',
      triggerTurn: 5,
      faction: 'shu',
      cityId: 'xiapi',
      fallbackCityIds: ['wan'],
      troops: 5500,
      goldBonus: 220,
      headline: { en: 'Runan Loyalists Rally to Liu Bei!', zh: '汝南义军齐聚归附刘皇叔！' },
      description: {
        en: '5,500 Han loyalist volunteers join Liu Bei’s eastern strike force (+220 Gold).',
        zh: '汝南五千五百汉室义师来投，助刘备袭扰许都！',
      },
    },
  ],
  introChronicle: (faction, chosenTechNames) => {
    const gadgetEn = chosenTechNames?.length ? ` Deployed Chrono-Loadout: ${chosenTechNames.map((t) => t.en).join(', ')}.` : '';
    const gadgetZh = chosenTechNames?.length ? ` 已携穿越奇器：【${chosenTechNames.map((t) => t.zh).join('、')}】。` : '';
    return {
      en: `Feb 200 AD — Turning Point: Battle of Guandu! You advise ${faction.name.en} across the 8-city Northern Plains theater.${gadgetEn} Hold 2 of 3 strongholds (Ye, Puyang, Xuchang) for 3 months or lead in VP after Month 10!`,
      zh: `建安五年二月——【历史转折 · 官渡之战】打响！你辅佐${faction.name.zh}决战中原八城。${gadgetZh}连据三大要塞（邺城、濮阳、许昌）中之二满三回合，或第 10 月积分第一即胜！`,
    };
  },
  pickStoryEvent: pickGuandu200StoryEvent,
  resolveStoryEvent: resolveGuandu200StoryEvent,
};
