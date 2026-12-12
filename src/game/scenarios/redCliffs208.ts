import type { GameState, LocalizedText, PlayableFactionId, StoryEvent } from '../types.js';
import type { ScenarioDefinition, ScenarioStoryResolution } from './types.js';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickRedCliffsStoryEvent(state: GameState): StoryEvent | null {
  if (state.activeEvent) return null;
  const { turn, playerFaction, chrono, scenario } = state;

  // Turn 2 (Nov 208 AD): The Chained Fleet & Pang Tong's Ruse
  if (turn === 2 && !chrono.triggeredEventIds.includes('rc_chained_fleet')) {
    if (playerFaction === 'wei') {
      return {
        id: 'rc_chained_fleet',
        kind: 'fated_crisis',
        heroId: 'caocao',
        title: {
          en: 'Chrono-Alert: Pang Tong’s Chained-Boat Ruse (连环计)',
          zh: '先知预警：庞统献连环计！',
        },
        subtitle: {
          en: 'Nov 208 AD · Red Cliffs Turning Point',
          zh: '建安十三年十一月 · 赤壁关键节点',
        },
        body: {
          en: 'Northern infantry suffer badly from seasickness on the Yangtze. A southern scholar named Pang Tong urges Cao Cao to chain the warships together with iron links. You know from history this will turn the fleet into a floating inferno!',
          zh: '北方将士不习水战、晕船疫病四起。凤雏庞统献策以铁索连舟稳固战舰——你深知此乃火烧赤壁的致命死局！',
        },
        choices: [
          {
            id: 'rc_wei_break_chains',
            label: { en: 'Expose the Ruse & Separate the Warships (-160 Gold)', zh: '识破连环计，急令拆索分泊（耗 160 金）' },
            desc: {
              en: 'Prevent the Red Cliffs fire catastrophe! Divergence +16%, Trust +10 (fleets lose 1,200 during refit).',
              zh: '彻底破解火烧赤壁之劫！历史偏移 +16%，主公信任 +10（分泊整编耗损 1,200 兵）。',
            },
            goldCost: 160,
          },
          {
            id: 'rc_wei_keep_chains',
            label: { en: 'Keep the Chained Armada for Immediate Assault', zh: '保留铁索连舟以稳军心速战' },
            desc: {
              en: '+2,000 naval troops & +10 Drill at Jiangling now, but beware if the Southeast Wind turns!',
              zh: '江陵水师立增 2,000、练度 +10，然若东南风起恐遭毁灭性火攻！',
            },
          },
        ],
      };
    }

    // Wu or Shu perspective
    return {
      id: 'rc_chained_fleet',
      kind: 'fated_crisis',
      heroId: playerFaction === 'wu' ? 'huanggai' : 'pangtong',
      title: {
        en: 'The Chained-Fleet Stratagem (苦肉连环计)',
        zh: '连环苦肉计：锁定曹军水寨',
      },
      subtitle: {
        en: 'Nov 208 AD · Preparing the Red Cliffs Inferno',
        zh: '建安十三年十一月 · 赤壁火攻前奏',
      },
      body: {
        en: 'Cao Cao’s colossal northern host crowds the riverbanks of Jiangling. Pang Tong and Huang Gai offer a daring double ruse: trick Wei into chaining their fleets together and ready oil-soaked fire ships!',
        zh: '曹操大军云集江陵北岸。庞统、黄盖请行连环苦肉之计：诱使曹军铁索连舟，并备齐膏油柴草火船待风而发！',
      },
      choices: [
        {
          id: 'rc_allies_spring_ruse',
          label: { en: 'Approve the Chained-Boat & Fire-Ship Plot (-150 Gold)', zh: '准行连环苦肉计，密造火船（耗 150 金）' },
          desc: {
            en: 'Arms the Red Cliffs Inferno for Month 4 (+12 Trust, +1,500 marines at Chaisang/Jiangxia).',
            zh: '备妥赤壁火船大阵（第 4 月借风火攻威力倍增），信任 +12，增兵 1,500。',
          },
          goldCost: 150,
        },
        {
          id: 'rc_allies_direct_reinforce',
          label: { en: 'Invest Directly in River Garrisons', zh: '实打实扩编水陆主力' },
          desc: {
            en: '+2,600 troops & +10 Drill at your frontline stronghold, Suspicion -6.',
            zh: '前线大营增兵 2,600、练度 +10，朝堂猜忌 -6。',
          },
        },
      ],
    };
  }

  // Turn 4 (Jan 209 AD): Borrowing the Southeast Wind / Fire at Red Cliffs
  if (turn === 4 && !chrono.triggeredEventIds.includes('rc_east_wind')) {
    const unchained = Boolean(scenario?.flags?.weiUnchained);
    if (playerFaction === 'wei') {
      return {
        id: 'rc_east_wind',
        kind: unchained ? 'what_if' : 'fated_crisis',
        heroId: 'caocao',
        title: unchained
          ? { en: 'The Southeast Wind Blows — Fleet Unchained!', zh: '东南风起——幸而早已拆索！' }
          : { en: 'Inferno at Red Cliffs! The Southeast Wind Turns!', zh: '借东风！火烧赤壁惨变！' },
        subtitle: {
          en: 'Jan 209 AD · Decisive Night on the Yangtze',
          zh: '建安十四年正月 · 长江决战之夜',
        },
        body: unchained
          ? {
              en: 'In dead winter, a freak southeast gale sweeps across the Yangtze as Huang Gai’s fire ships charge! Because you separated the fleets earlier, Wei’s squadrons maneuver clear and counter-attack!',
              zh: '隆冬忽起东南狂风，黄盖火船乘风扑来！幸得你早先识破连环计分泊战舰，曹魏水师从容避火反击！',
            }
          : {
              en: 'A freak winter southeast gale blows straight into Wei’s chained armada! Huang Gai’s blazing fire ships slam into the iron-linked prows, threatening to consume Jiangling’s entire expeditionary force!',
              zh: '隆冬骤起东南狂风，黄盖数十艘火船直冲铁索连舟！烈焰蔽天，江陵曹军水寨危在旦夕！',
            },
        choices: unchained
          ? [
              {
                id: 'rc_wei_counter_ambush',
                label: { en: 'Launch Counter-Volley Against the Fire Ships!', zh: '万箭齐发反击东吴火船！' },
                desc: {
                  en: 'Chaisang/Jiangxia defenders lose 2,400 troops; Wei gains +12 Drill & +10 Trust!',
                  zh: '反创孙刘前线水师 2,400 人，曹魏江陵练度 +12、主公信任 +10！',
                },
              },
              {
                id: 'rc_wei_secure_shore',
                label: { en: 'Consolidate River Banks & Supply Lines', zh: '稳固北岸水寨与后勤粮道' },
                desc: {
                  en: '+2,000 troops & +300 Food at Jiangling/Xiangyang.',
                  zh: '江陵/襄阳增兵 2,000、补粮 300。',
                },
              },
            ]
          : [
              {
                id: 'rc_wei_cut_cables',
                label: { en: 'Emergency Retreat & Salvage the Vanguard (-200 Gold)', zh: '断索突围，抢救主力（耗 200 金）' },
                desc: {
                  en: 'Contain the inferno: Jiangling loses 2,200 troops instead of 4,200.',
                  zh: '及时止损：江陵损兵减至 2,200（否则损兵 4,200）。',
                },
                goldCost: 200,
              },
              {
                id: 'rc_wei_hold_line',
                label: { en: 'Stand Fast Through the Smoke', zh: '死守水寨不退一步' },
                desc: {
                  en: 'Heavy fire casualties (-4,200 at Jiangling), but Cao Cao’s veterans gain +12 Loyalty.',
                  zh: '江陵水寨遭烈火重创减员 4,200，然残部死志激发（全军忠诚 +12）。',
                },
              },
            ],
      };
    }

    // Wu or Shu perspective
    const ruseReady = Boolean(scenario?.flags?.chainedFleetReady);
    return {
      id: 'rc_east_wind',
      kind: 'fated_crisis',
      heroId: playerFaction === 'wu' ? 'zhouyu' : 'zhugeliang',
      title: {
        en: 'Borrowing the Southeast Wind: Fire at Red Cliffs!',
        zh: '借东风 · 火烧赤壁！',
      },
      subtitle: {
        en: 'Jan 209 AD · The Moment That Made Three Kingdoms',
        zh: '建安十四年正月 · 决定天下三分之夜',
      },
      body: {
        en: 'Against all winter odds, the wind shifts fiercely to the southeast! Across the dark river, Cao Cao’s camp lanterns glow like stars. Now is the hour to unleash the fire ships!',
        zh: '寒冬腊月，江面忽转猛烈东南风！北岸曹军连营灯火如昼，正是纵火破敌、奠定三分天下的千载良机！',
      },
      choices: [
        {
          id: 'rc_allies_fire_strike',
          label: { en: 'Unleash the Fire Ships Across the Yangtze!', zh: '乘风放火，火船直冲曹营！' },
          desc: {
            en: ruseReady
              ? 'Chained Fleet devastated! Wei’s Jiangling loses 4,200 troops & 1 Wall; +12 Trust!'
              : 'Blazing river assault! Wei’s Jiangling loses 2,600 troops; +8 Trust!',
            zh: ruseReady
              ? '连环船阵尽成火海！曹魏江陵暴损 4,200 兵且城防 -1，主公信任 +12！'
              : '乘风火攻重创曹军！江陵魏军减员 2,600，主公信任 +8！',
          },
        },
        {
          id: 'rc_allies_cut_huarong',
          label: { en: 'Ambush Huarong Road & Seize War Chests', zh: '伏击华容道，截获曹军辎重' },
          desc: {
            en: 'Wei loses 1,800 troops at Jiangling; you capture +350 Gold & +350 Food!',
            zh: '截杀魏军 1,800 人，并缴获曹军军资 350 金、军粮 350！',
          },
        },
      ],
    };
  }

  // Turn 6 (Mar 209 AD): The Race for Jingzhou
  if (turn === 6 && !chrono.triggeredEventIds.includes('rc_jingzhou_race')) {
    return {
      id: 'rc_jingzhou_race',
      kind: 'what_if',
      heroId: playerFaction === 'wu' ? 'zhouyu' : playerFaction === 'shu' ? 'zhugeliang' : 'caoren',
      title: {
        en: 'After the Flames: The Race for Jingzhou',
        zh: '赤壁余波：孙刘争锋荆州',
      },
      subtitle: {
        en: 'Mar 209 AD · Alliances Fracture Over the Spoils',
        zh: '建安十四年三月 · 战后分赃起龃龉',
      },
      body: {
        en: 'With the winter river campaign turning into a scramble for Jiangling, Jiangxia, and Changsha, the fragile Sun–Liu alliance begins to fracture while Wei regroups in the north.',
        zh: '赤壁大火之后，江陵、江夏、长沙归属顿成焦点。孙刘盟约渐生裂痕，曹魏则趁隙于北岸重整旗鼓！',
      },
      choices: [
        {
          id: 'rc_race_bold_claim',
          label: { en: 'Press Your Claim Aggressively', zh: '寸步不让，强夺荆襄要冲' },
          desc: {
            en: '+2,400 fresh troops & +10 Drill at your chief stronghold; Shu–Wu truce ends if active.',
            zh: '核心大营增兵 2,400、练度 +10；若孙刘尚在停战则盟约破裂。',
          },
        },
        {
          id: 'rc_race_diplomatic_reserve',
          label: { en: 'Stabilize Logistics & Rally Allies', zh: '稳固粮饷，从容图之' },
          desc: {
            en: '+300 Gold, +300 Food, and +8 Loyalty for all active heroes.',
            zh: '军饷 +300 金、军粮 +300，麾下众将忠诚 +8。',
          },
        },
      ],
    };
  }

  return null;
}

function resolveRedCliffsStoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const player = state.playerFaction;
  const factions = { ...state.factions };
  const cities = { ...state.cities };
  const generals = { ...state.generals };
  const diplomacy = { ...state.diplomacy };
  const chrono = { ...state.chrono };
  const flags = { ...(state.scenario?.flags ?? {}) };

  const adjustCity = (id: string, fn: (c: (typeof cities)[string]) => (typeof cities)[string]) => {
    if (cities[id]) cities[id] = fn(cities[id]);
  };
  const firstOwned = (fid: PlayableFactionId, preferred: string[]): string | undefined =>
    preferred.find((id) => cities[id]?.owner === fid) ??
    Object.values(cities).find((c) => c.owner === fid)?.id;

  let logText: LocalizedText | null = null;

  switch (choiceId) {
    case 'rc_wei_break_chains': {
      const cost = Math.min(factions.wei.gold, 160);
      factions.wei = { ...factions.wei, gold: factions.wei.gold - cost };
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, troops: Math.max(2000, c.troops - 1200) }));
      flags.weiUnchained = true;
      chrono.divergence = clamp(chrono.divergence + 16, 0, 100);
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Chrono-Intervention! Cao Cao exposed Pang Tong’s chained-boat trap and separated the Yangtze squadrons (+16% Divergence)!',
        zh: '惊天改命！曹操依你所谏识破庞统连环计，急令拆索分泊，赤壁火攻杀局已破！',
      };
      break;
    }
    case 'rc_wei_keep_chains': {
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, troops: c.troops + 2000, drill: clamp(c.drill + 10, 0, 100) }));
      flags.weiUnchained = false;
      logText = {
        en: 'Kept the iron-chained armada ready for an immediate river push (+2,000 troops, +10 Drill).',
        zh: '铁索连舟军心暂稳，江陵水师增兵 2,000、练度 +10，然火患未除。',
      };
      break;
    }
    case 'rc_allies_spring_ruse': {
      const cost = Math.min(factions[player].gold, 150);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      const baseId = firstOwned(player, player === 'wu' ? ['chaisang', 'lujiang'] : ['jiangxia', 'changsha']);
      if (baseId) adjustCity(baseId, (c) => ({ ...c, troops: c.troops + 1500 }));
      flags.chainedFleetReady = true;
      chrono.trust = clamp(chrono.trust + 12, 0, 100);
      logText = {
        en: 'Pang Tong & Huang Gai’s chained-fleet ruse succeeded! Oil-soaked fire ships await the winter wind (+1,500 marines).',
        zh: '连环苦肉计大功告成！曹军果然铁索连舟，油船柴草齐备静待东风！',
      };
      break;
    }
    case 'rc_allies_direct_reinforce': {
      const baseId = firstOwned(player, player === 'wu' ? ['chaisang', 'lujiang'] : ['jiangxia', 'changsha']);
      if (baseId) adjustCity(baseId, (c) => ({ ...c, troops: c.troops + 2600, drill: clamp(c.drill + 10, 0, 100) }));
      chrono.suspicion = clamp(chrono.suspicion - 6, 0, 100);
      logText = {
        en: 'Bolstered river garrisons directly (+2,600 troops, +10 Drill, -6 Suspicion).',
        zh: '大举扩编江防主力（增兵 2,600、练度 +10，朝堂猜忌 -6）。',
      };
      break;
    }
    case 'rc_wei_counter_ambush': {
      const target = firstOwned('wu', ['chaisang', 'lujiang']) ?? firstOwned('shu', ['jiangxia']);
      if (target) adjustCity(target, (c) => ({ ...c, troops: Math.max(1500, c.troops - 2400) }));
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, drill: clamp(c.drill + 12, 0, 100) }));
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Unchained Wei warships maneuvered around the fire ships and shattered the southern vanguard (-2,400 enemy troops)!',
        zh: '曹魏分泊战船从容避火，万箭反击重创孙刘先锋 2,400 人！',
      };
      break;
    }
    case 'rc_wei_secure_shore': {
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, troops: c.troops + 2000 }));
      factions.wei = { ...factions.wei, food: factions.wei.food + 300 };
      logText = {
        en: 'Wei’s unchained fleet held firm along the northern bank (+2,000 troops, +300 Food).',
        zh: '曹魏水寨安然无恙，北岸增兵 2,000、补粮 300！',
      };
      break;
    }
    case 'rc_wei_cut_cables': {
      const cost = Math.min(factions.wei.gold, 200);
      factions.wei = { ...factions.wei, gold: factions.wei.gold - cost };
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, troops: Math.max(1800, c.troops - 2200) }));
      logText = {
        en: 'Cut the blazing iron chains in panic — heavy losses (-2,200 troops), but Wei’s core army escaped!',
        zh: '火海中急砍铁索突围，损兵 2,200 然主力尚存一战之力！',
      };
      break;
    }
    case 'rc_wei_hold_line': {
      const jId = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (jId) adjustCity(jId, (c) => ({ ...c, troops: Math.max(1500, c.troops - 4200) }));
      for (const g of Object.values(generals)) {
        if (g.faction === 'wei' && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 12, 0, 100) };
        }
      }
      logText = {
        en: 'Red Cliffs burned bright across the Yangtze (-4,200 Wei troops), yet Cao Cao’s veterans swore fierce loyalty (+12)!',
        zh: '赤壁烈火焚江，曹军惨损 4,200，然残部死战归心（全军忠诚 +12）！',
      };
      break;
    }
    case 'rc_allies_fire_strike': {
      const weiTarget = firstOwned('wei', ['jiangling', 'xiangyang']);
      const heavy = Boolean(flags.chainedFleetReady);
      if (weiTarget) {
        adjustCity(weiTarget, (c) => ({
          ...c,
          troops: Math.max(1800, c.troops - (heavy ? 4200 : 2600)),
          defense: heavy ? Math.max(1, c.defense - 1) : c.defense,
          wallScar: heavy ? 2 : c.wallScar,
        }));
      }
      chrono.trust = clamp(chrono.trust + (heavy ? 12 : 8), 0, 100);
      logText = heavy
        ? {
            en: 'FIRE AT RED CLIFFS! Driven by the Southeast Wind, fire ships consumed Cao Cao’s chained armada (-4,200 Wei troops, -1 Wall)!',
            zh: '火烧赤壁！东南狂风助烈焰吞没铁索连舟，曹魏江陵大营暴损 4,200 兵、城防 -1！',
          }
        : {
            en: 'Blazing fire ships tore through Wei’s forward docks (-2,600 Wei troops)!',
            zh: '乘风火攻冲破曹军前寨，魏军减员 2,600！',
          };
      break;
    }
    case 'rc_allies_cut_huarong': {
      const weiTarget = firstOwned('wei', ['jiangling', 'xiangyang']);
      if (weiTarget) adjustCity(weiTarget, (c) => ({ ...c, troops: Math.max(1800, c.troops - 1800) }));
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 350,
        food: factions[player].food + 350,
      };
      logText = {
        en: 'Ambush along Huarong Road! Cut down 1,800 retreating Wei troops and captured +350 Gold & +350 Food!',
        zh: '华容道设伏大获全胜！截杀魏军 1,800，缴获金 350、粮 350！',
      };
      break;
    }
    case 'rc_race_bold_claim': {
      const baseId = firstOwned(
        player,
        player === 'wei' ? ['jiangling', 'xiangyang'] : player === 'wu' ? ['chaisang', 'jianye'] : ['jiangxia', 'changsha']
      );
      if (baseId) adjustCity(baseId, (c) => ({ ...c, troops: c.troops + 2400, drill: clamp(c.drill + 10, 0, 100) }));
      if (diplomacy['shu-wu']) {
        diplomacy['shu-wu'] = { ...diplomacy['shu-wu'], score: -45, truceTurnsLeft: 0, status: 'hostile' };
      }
      logText = {
        en: 'Pressed your claim on Jingzhou (+2,400 troops, +10 Drill) — the Sun–Liu pact gives way to fierce rivalry!',
        zh: '强争荆州要冲（增兵 2,400、练度 +10），孙刘同盟自此破裂转入角逐！',
      };
      break;
    }
    case 'rc_race_diplomatic_reserve': {
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 300,
        food: factions[player].food + 300,
      };
      for (const g of Object.values(generals)) {
        if (g.faction === player && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 8, 0, 100) };
        }
      }
      logText = {
        en: 'Secured supply lines and rallied officers (+300 Gold, +300 Food, +8 Hero Loyalty).',
        zh: '稳固后勤粮道、犒赏三军（金 +300、粮 +300，众将忠诚 +8）。',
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
      generals,
      diplomacy,
      chrono: {
        ...chrono,
        triggeredEventIds: [...chrono.triggeredEventIds, state.activeEvent?.id ?? choiceId],
      },
      scenario: state.scenario ? { ...state.scenario, flags } : state.scenario,
      activeEvent: null,
    },
    logText,
  };
}

export const RED_CLIFFS_208_SCENARIO: ScenarioDefinition = {
  id: 'red_cliffs_208',
  mode: 'theater_campaign',
  title: {
    en: 'Battle of Red Cliffs (208 AD)',
    zh: '赤壁之战 · 烈火长江（208年）',
  },
  shortTitle: {
    en: 'Red Cliffs (208)',
    zh: '赤壁之战',
  },
  subtitle: {
    en: '8-city Yangtze theater · 10 monthly turns · Break Cao Cao’s armada or conquer the south!',
    zh: '八城长江战区 · 十月决战 · 孙刘合纵拒曹，还是魏武横江一统？',
  },
  eraLabel: {
    en: 'Oct 208 AD · Battle of Red Cliffs',
    zh: '建安十三年十月 · 赤壁鏖兵',
  },
  briefing: {
    en: 'Cao Cao sweeps into Jingzhou with a colossal northern armada aimed straight at Jiangdong. Sun Quan and Liu Bei forge an urgent alliance across the Yangtze. Seize 2 of 3 river strongholds (Jiangling, Jiangxia, Chaisang) for 3 turns or lead in Victory Points after 10 months!',
    zh: '曹操南下荆州、饮马长江，孙权刘备急结盟约共拒强敌。火攻水师、铁索连环，连据三大江防要塞（江陵、江夏、柴桑）中之二满三回合，或第 10 月积分居首者胜！',
  },
  historicalOutcome: {
    en: 'Historically, Zhou Yu and Zhuge Liang exploited the southeast winter wind to burn Cao Cao’s chained fleet at Red Cliffs, shattering northern unification and forging the Three Kingdoms.',
    zh: '史实中周瑜、诸葛亮借东南风火烧赤壁，曹军大败北退，天下三分之势自此奠定。',
  },
  estimatedMinutes: [45, 90],
  recommendedPlayers: {
    en: '1 Player vs. 2 AI · ~45–90 min',
    zh: '单人长江决战 · 约 45–90 分钟',
  },
  startYear: 208,
  startMonth: 10,
  startSeason: 'autumn',
  turnUnit: 'month',
  playableFactions: ['wei', 'shu', 'wu'],
  activeCityIds: [
    'xiangyang',
    'jiangling',
    'jiangxia',
    'changsha',
    'chaisang',
    'lujiang',
    'hefei',
    'jianye',
  ],
  coverRulerIds: {
    wei: 'caocao',
    shu: 'zhugeliang',
    wu: 'zhouyu',
  },
  cityOverrides: {
    xiangyang: { owner: 'wei', troops: 11500, defense: 4, farming: 3, trade: 3, drill: 68, support: 66, isCapital: true },
    jiangling: { owner: 'wei', troops: 15000, defense: 3, farming: 3, trade: 3, drill: 64, support: 58 },
    hefei: { owner: 'wei', troops: 11000, defense: 4, farming: 2, trade: 2, drill: 72, support: 66 },
    jiangxia: { owner: 'shu', troops: 12500, defense: 3, farming: 3, trade: 3, drill: 76, support: 78, isCapital: true },
    changsha: { owner: 'neutral', troops: 5500, defense: 2, farming: 3, trade: 3, drill: 55, support: 62 },
    chaisang: { owner: 'wu', troops: 13000, defense: 3, farming: 3, trade: 4, drill: 78, support: 76 },
    lujiang: { owner: 'wu', troops: 8500, defense: 3, farming: 2, trade: 3, drill: 68, support: 70 },
    jianye: { owner: 'wu', troops: 12000, defense: 4, farming: 4, trade: 5, drill: 72, support: 78, isCapital: true },
  },
  factionOverrides: {
    wei: { gold: 1120, food: 1280, difficulty: 'normal' },
    shu: { gold: 920, food: 1080, difficulty: 'hard' },
    wu: { gold: 1060, food: 1140, difficulty: 'challenging' },
  },
  heroPlacements: {
    // Wei
    caocao: { faction: 'wei', cityId: 'jiangling', status: 'active', level: 4, loyalty: 100 },
    xuchu: { faction: 'wei', cityId: 'jiangling', status: 'active', level: 3, loyalty: 98 },
    caoren: { faction: 'wei', cityId: 'jiangling', status: 'active', level: 3, loyalty: 96 },
    xiahoudun: { faction: 'wei', cityId: 'xiangyang', status: 'active', level: 3, loyalty: 98 },
    jiaxu: { faction: 'wei', cityId: 'xiangyang', status: 'active', level: 3, loyalty: 88 },
    zhangliao: { faction: 'wei', cityId: 'hefei', status: 'active', level: 3, loyalty: 95 },
    yujin: { faction: 'wei', cityId: 'hefei', status: 'active', level: 2, loyalty: 90 },
    // Shu
    liubei: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 100 },
    zhugeliang: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 4, loyalty: 100 },
    guanyu: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 4, loyalty: 100 },
    zhangfei: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 100 },
    zhaoyun: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 98 },
    pangtong: { faction: 'shu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 92 },
    // Wu
    zhouyu: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 4, loyalty: 100 },
    huanggai: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 3, loyalty: 98 },
    xiaoqiao: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 2, loyalty: 96 },
    ganning: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 3, loyalty: 90 },
    chengpu: { faction: 'wu', cityId: 'lujiang', status: 'active', level: 3, loyalty: 95 },
    lumeng: { faction: 'wu', cityId: 'lujiang', status: 'active', level: 2, loyalty: 94 },
    sunquan: { faction: 'wu', cityId: 'jianye', status: 'active', level: 3, loyalty: 100 },
  },
  diplomacyOverrides: {
    'shu-wu': { score: 72, status: 'allied', truceTurnsLeft: 4 },
    'shu-wei': { score: -90, status: 'war', truceTurnsLeft: 0 },
    'wei-wu': { score: -85, status: 'war', truceTurnsLeft: 0 },
  },
  fixedActionPoints: 3,
  initialFlags: {
    weiUnchained: false,
    chainedFleetReady: false,
  },
  mapFocus: {
    centerX: 625,
    centerY: 425,
    defaultZoom: 1.85,
    bounds: { minX: 415, maxX: 845, minY: 270, maxY: 575 },
  },
  victory: {
    maxTurns: 10,
    cityCountTarget: null,
    objectiveCityIds: ['jiangling', 'jiangxia', 'chaisang'],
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
      en: 'Hold all 3 river strongholds (Jiangling, Jiangxia, Chaisang), hold 2 of 3 for 3 turns, or lead in VP after Month 10.',
      zh: '尽据三大江防要塞（江陵、江夏、柴桑），或连据其中二城满 3 回合，或第 10 月终局积分第一即胜。',
    },
  },
  features: {
    enableTechResearch: false,
    enableCitySpecialties: false,
    enableWanderingHeroes: false,
    enableGrandCoalition: false,
    startingLoadoutChoices: ['gunpowder', 'spyglass', 'steamship'],
    startingLoadoutPickCount: 1,
  },
  reinforcementWaves: [
    {
      id: 'rc_wave_wei_north',
      triggerTurn: 3,
      faction: 'wei',
      cityId: 'xiangyang',
      fallbackCityIds: ['jiangling', 'hefei'],
      troops: 6000,
      goldBonus: 240,
      heroIds: ['zhanghe', 'wenpin'],
      headline: { en: 'Northern Cavalry Reinforces Xiangyang!', zh: '张合、文聘率北方精兵抵襄阳！' },
      description: {
        en: 'Zhang He & Wen Pin reinforce Wei’s Jingzhou staging base (+6,000 troops, +240 Gold).',
        zh: '张合、文聘统六千精锐抵达襄阳助战曹魏！',
      },
    },
    {
      id: 'rc_wave_wu_jianye',
      triggerTurn: 4,
      faction: 'wu',
      cityId: 'jianye',
      fallbackCityIds: ['lujiang', 'chaisang'],
      troops: 6000,
      foodBonus: 260,
      heroIds: ['taishici', 'zhoutai'],
      headline: { en: 'Jiangdong Reserves Sail Upriver!', zh: '太史慈、周泰统建业水师驰援！' },
      description: {
        en: 'Taishi Ci & Zhou Tai rally 6,000 coastal levies from Jianye.',
        zh: '太史慈、周泰率六千江东劲卒出建业西进！',
      },
    },
    {
      id: 'rc_wave_shu_jingnan',
      triggerTurn: 5,
      faction: 'shu',
      cityId: 'changsha',
      fallbackCityIds: ['jiangxia', 'jiangling'],
      troops: 5500,
      goldBonus: 200,
      heroIds: ['huangzhong', 'weiyan'],
      headline: { en: 'Huang Zhong & Wei Yan Rally to Liu Bei!', zh: '黄忠、魏延归附刘皇叔！' },
      description: {
        en: 'Inspired by Liu Bei’s benevolence, veteran archer Huang Zhong & Wei Yan bring 5,500 men!',
        zh: '感佩刘备仁德，老将黄忠、猛将魏延率五千五百荆南精兵来投！',
      },
    },
    {
      id: 'rc_wave_wei_hefei',
      triggerTurn: 7,
      faction: 'wei',
      cityId: 'hefei',
      fallbackCityIds: ['xiangyang', 'jiangling'],
      troops: 6000,
      heroIds: ['yuejin'],
      headline: { en: 'Huainan Column Bolsters Hefei!', zh: '乐进率淮南劲旅驰援合肥！' },
      description: {
        en: 'Yue Jin reinforces Hefei with 6,000 northern troops, threatening Jianye from the Huai.',
        zh: '五子良将乐进率六千精兵入驻合肥，威慑建业！',
      },
    },
  ],
  introChronicle: (faction, chosenTechNames) => {
    const gadgetEn = chosenTechNames?.length ? ` Deployed Chrono-Loadout: ${chosenTechNames.map((t) => t.en).join(', ')}.` : '';
    const gadgetZh = chosenTechNames?.length ? ` 已携穿越奇器：【${chosenTechNames.map((t) => t.zh).join('、')}】。` : '';
    return {
      en: `Oct 208 AD — Turning Point: Battle of Red Cliffs! You advise ${faction.name.en} across the 8-city Yangtze theater.${gadgetEn} Hold 2 of 3 river strongholds (Jiangling, Jiangxia, Chaisang) for 3 months or lead in VP after Month 10!`,
      zh: `建安十三年十月——【历史转折 · 赤壁之战】打响！你临危辅佐${faction.name.zh}决战长江八城。${gadgetZh}连据三大要塞（江陵、江夏、柴桑）中之二满三回合，或第 10 月积分居首者胜！`,
    };
  },
  pickStoryEvent: pickRedCliffsStoryEvent,
  resolveStoryEvent: resolveRedCliffsStoryEvent,
};
