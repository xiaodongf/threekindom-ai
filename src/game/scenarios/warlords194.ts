import { VICTORY_CITY_TARGET } from '../data.js';
import type { GameState, LocalizedText, StoryEvent } from '../types.js';
import type { ScenarioDefinition, ScenarioStoryResolution } from './types.js';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickWarlords194StoryEvent(state: GameState): StoryEvent | null {
  if (state.activeEvent) return null;
  const { turn, playerFaction, chrono } = state;

  // Turn 2: Emperor Xian Escapes Chang'an — Who Hosts the Son of Heaven?
  if (turn === 2 && !chrono.triggeredEventIds.includes('w194_emperor_xian')) {
    return {
      id: 'w194_emperor_xian',
      kind: 'what_if',
      heroId:
        playerFaction === 'wei'
          ? 'caocao'
          : playerFaction === 'yuan'
            ? 'tianfeng'
            : playerFaction === 'lubu'
              ? 'chengong'
              : playerFaction === 'zhanglu'
                ? 'yanpu'
                : undefined,
      title: {
        en: 'The Emperor Flees East: Host the Son of Heaven! (奉天子以令不臣)',
        zh: '天子东归：奉天子以令不臣！',
      },
      subtitle: {
        en: '194–196 AD · Greatest Political Prize of the Early Era',
        zh: '兴平乱世 · 争夺大汉正统天机',
      },
      body: {
        en: 'Young Emperor Xian has escaped the warring remnants in Chang’an! In textbook history, Cao Cao raced to welcome the Emperor to Xuchang and leveraged imperial edicts to dominate northern China.',
        zh: '汉献帝摆脱李傕郭汜挟持东归洛阳！史书中曹操抢先迎帝迁许，借「奉天子以令不臣」之势席卷中原——此刻机会就在眼前！',
      },
      choices: [
        {
          id: 'w194_welcome_emperor',
          label: { en: 'Dispatch Escort & Welcome the Emperor (-220 Gold)', zh: '重金遣精骑迎奉天子（耗 220 金）' },
          desc: {
            en: '+14 Trust, +15 Loyalty for all active heroes, +2,200 imperial volunteers (+12% Divergence if not Wei).',
            zh: '主公信任 +14、全将忠诚 +15、义师来投 +2,200 兵（非曹魏则历史偏移 +12%）。',
          },
          goldCost: 220,
        },
        {
          id: 'w194_focus_realm',
          label: { en: 'Focus on Local Granaries & Armaments', zh: '暂不争虚名，专注本境农战' },
          desc: {
            en: '+250 Gold, +300 Food & Suspicion -6.',
            zh: '金 +250、粮 +300，朝堂猜忌 -6。',
          },
        },
      ],
    };
  }

  // Turn 4: Yuan Shu's Imperial Seal Temptation
  if (turn === 4 && !chrono.triggeredEventIds.includes('w194_imperial_seal')) {
    if (playerFaction === 'yuanshu') {
      return {
        id: 'w194_imperial_seal',
        kind: 'fated_crisis',
        heroId: 'yuanshu',
        title: {
          en: 'Chrono-Alert: Do Not Claim the Throne Yet! (袁术称帝之祸)',
          zh: '先知预警：切忌过早僭号称帝！',
        },
        subtitle: {
          en: '195–197 AD · Yuan Shu’s Historic Downfall',
          zh: '建安前夜 · 仲家覆灭死局预警',
        },
        body: {
          en: 'Holding the Jade Imperial Seal in Huainan, Yuan Shu prepares to crown himself Emperor of Zhong! You remember history: premature usurpation united Cao Cao, Lü Bu, Sun Ce, and Liu Bei to annihilate him.',
          zh: '手握传国玉玺，袁术欲于淮南急不可耐称帝建号「仲家」！你深知史书结局：贸然称帝立招群雄共讨、众叛亲离！',
        },
        choices: [
          {
            id: 'w194_yuanshu_restrain',
            label: { en: 'Persuade Yuan Shu to Wait & Build Strength', zh: '力谏主公秘藏玉玺，先平中原再论大位！' },
            desc: {
              en: 'Avert coalition disaster! +14 Trust, +14% Divergence, +2,400 troops & +12 Loyalty!',
              zh: '避开天下共讨之劫！主公信任 +14、历史偏移 +14%、增兵 2,400、全将忠诚 +12！',
            },
          },
          {
            id: 'w194_yuanshu_crown',
            label: { en: 'Proclaim the Zhong Dynasty Immediately!', zh: '顺其心意，即刻登基称帝！' },
            desc: {
              en: '+500 Gold & +3,500 imperial levies, but all neighbors turn hostile (-35 relations)!',
              zh: '立得 +500 金与御林军 +3,500，然四邻诸侯关系暴跌 -35！',
            },
          },
        ],
      };
    }

    if (playerFaction === 'wu' && state.generals.sunce?.faction === 'wu') {
      return {
        id: 'w194_imperial_seal',
        kind: 'fated_crisis',
        heroId: 'sunce',
        title: {
          en: 'Chrono-Alert: Xu Gong’s Assassins Stalk Sun Ce! (小霸王遇刺预警)',
          zh: '先知预警：许贡门客密谋刺杀孙策！',
        },
        subtitle: {
          en: 'Jiangdong Crisis · Saving the Little Conqueror',
          zh: '穿越天机 · 挽救江东小霸王',
        },
        body: {
          en: 'Sun Ce loves riding out into the hills of Wu with almost no escort! Your 2026 history notes scream a warning: vengeful retainers of Xu Gong will ambush him in the forest and cut short his blazing life at 25.',
          zh: '孙策豪迈无羁、常单骑出猎吴郡山林！你的史书记忆骤然警醒：许贡门客将伏于林间毒箭行刺，令江东小霸王英年早逝！',
        },
        choices: [
          {
            id: 'w194_save_sunce',
            label: { en: 'Assign Zhou Tai’s Bodyguards & Spring a Counter-Trap (-160 Gold)', zh: '密遣周泰护驾反杀刺客（耗 160 金）' },
            desc: {
              en: 'Sun Ce survives unharmed! Sun Ce War +3, Trust +15, Divergence +15%!',
              zh: '逆天救下小霸王！孙策武力 +3、主公信任 +15、历史偏移 +15%！',
            },
            goldCost: 160,
          },
          {
            id: 'w194_wu_fortify',
            label: { en: 'Focus on River Shipyards Instead', zh: '专心扩建江东水师船坞' },
            desc: {
              en: '+2,000 Jianye marines & Suspicion -6.',
              zh: '建业增水师 2,000、朝堂猜忌 -6。',
            },
          },
        ],
      };
    }

    if (playerFaction === 'lubu') {
      return {
        id: 'w194_imperial_seal',
        kind: 'fated_crisis',
        heroId: 'chengong',
        title: {
          en: 'Chrono-Alert: The Flood Trap of Xiapi (水淹下邳警示)',
          zh: '先知预警：曹操水淹下邳之策！',
        },
        subtitle: {
          en: 'Flying General’s Crossroads · Heed Chen Gong!',
          zh: '温侯生死局 · 切记听从陈宫高顺',
        },
        body: {
          en: 'Chen Gong and Gao Shun urge Lü Bu to establish outer flanking camps and stop listening to court flatterers. You know history: ignoring them led directly to Cao Cao flooding Xiapi and betrayals inside the gate!',
          zh: '陈宫、高顺力谏分兵犄角、严防曹军决水围城！史书中吕布猜忌刚愎、坐困孤城终遭部下倒戈献城！',
        },
        choices: [
          {
            id: 'w194_lubu_heed_chengong',
            label: { en: 'Empower Chen Gong & Gao Shun’s Camp-Breakers (-150 Gold)', zh: '重用陈宫高顺，扩编陷阵营（耗 150 金）' },
            desc: {
              en: '+2,600 elite troops, +14 Drill, all officers Loyalty +15, Trust +12, Divergence +14%!',
              zh: '精兵 +2,600、练度 +14、全将忠诚 +15、主公信任 +12、偏移 +14%！',
            },
            goldCost: 150,
          },
          {
            id: 'w194_lubu_raid',
            label: { en: 'Unleash Aggressive Cavalry Raids Across the Plains', zh: '铁骑四出劫掠中原粮草' },
            desc: {
              en: '+350 Gold & +350 Food immediately.',
              zh: '即刻掠得金 350、粮 350。',
            },
          },
        ],
      };
    }

    if (playerFaction === 'zhanglu') {
      return {
        id: 'w194_imperial_seal',
        kind: 'what_if',
        heroId: 'yanpu',
        title: {
          en: 'The Jade Seal of Hanzhong: Crown King of Hanning? (汉宁王劝进)',
          zh: '汉中得玉印：群臣劝进汉宁王！',
        },
        subtitle: {
          en: 'Celestial Master’s Crossroads · Yan Pu’s Counsel',
          zh: '五斗米道大计 · 阎圃谏言',
        },
        body: {
          en: 'Devotees unearth an ancient jade seal in the Hanzhong mountains and urge Zhang Lu to proclaim himself King of Hanning! Strategist Yan Pu warns that premature kingship will draw northern warlords straight down the mountain passes.',
          zh: '汉中百姓掘得古玉印，教众纷纷劝张鲁自立为「汉宁王」！谋士阎圃力谏：此时称王徒招中原强敌忌惮，不如兴办义舍、稳固天府门户！',
        },
        choices: [
          {
            id: 'w194_zhanglu_charity_houses',
            label: { en: 'Heed Yan Pu & Expand Charity Granaries (-140 Gold)', zh: '纳阎圃之谏，广设义舍济民（耗 140 金）' },
            desc: {
              en: '+2,500 devoted militia & +14 Support at Hanzhong, +300 Food, Trust +14, Divergence +12%!',
              zh: '汉中教众义兵 +2,500、民心 +14、军粮 +300、主公信任 +14、偏移 +12%！',
            },
            goldCost: 140,
          },
          {
            id: 'w194_zhanglu_king_hanning',
            label: { en: 'Proclaim the Kingdom of Hanning!', zh: '顺天应民，自立为汉宁王！' },
            desc: {
              en: '+3,200 zealous troops & +12 Drill at Hanzhong, +260 Gold, but neighbors grow wary (-20 relations).',
              zh: '汉中增兵 3,200、练度 +12、金 +260，然四邻诸侯心生戒忌（关系 -20）。',
            },
          },
        ],
      };
    }
  }

  return null;
}

function resolveWarlords194StoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const player = state.playerFaction;
  const factions = { ...state.factions };
  const cities = { ...state.cities };
  const generals = { ...state.generals };
  const diplomacy = { ...state.diplomacy };
  const chrono = { ...state.chrono };

  const playerCap =
    Object.values(cities).find((c) => c.owner === player && c.isCapital) ??
    Object.values(cities).find((c) => c.owner === player);

  let logText: LocalizedText | null = null;

  switch (choiceId) {
    case 'w194_welcome_emperor': {
      const cost = Math.min(factions[player].gold, 220);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (playerCap) {
        cities[playerCap.id] = { ...playerCap, troops: playerCap.troops + 2200 };
      }
      for (const g of Object.values(generals)) {
        if (g.faction === player && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 15, 0, 100) };
        }
      }
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      if (player !== 'wei') chrono.divergence = clamp(chrono.divergence + 12, 0, 100);
      logText = {
        en: `${factions[player].rulerName.en} welcomed Emperor Xian! Loyalists rally (+2,200 troops, +15 Hero Loyalty, +14 Trust)!`,
        zh: `${factions[player].rulerName.zh}抢先迎奉汉献帝！天下义士云集（增兵 2,200、全将忠诚 +15、主公信任 +14）！`,
      };
      break;
    }
    case 'w194_focus_realm': {
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 250,
        food: factions[player].food + 300,
      };
      chrono.suspicion = clamp(chrono.suspicion - 6, 0, 100);
      logText = {
        en: 'Focused on domestic granaries and war chests (+250 Gold, +300 Food, -6 Suspicion).',
        zh: '务实治境、广积粮饷（金 +250、粮 +300，猜忌 -6）。',
      };
      break;
    }
    case 'w194_yuanshu_restrain': {
      if (playerCap) {
        cities[playerCap.id] = { ...playerCap, troops: playerCap.troops + 2400 };
      }
      for (const g of Object.values(generals)) {
        if (g.faction === player && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 12, 0, 100) };
        }
      }
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 14, 0, 100);
      logText = {
        en: 'Chrono-Intervention! Yuan Shu shelved his premature coronation and consolidated Huainan (+2,400 troops, +14% Divergence)!',
        zh: '力挽狂澜！袁术依谏秘藏玉玺、稳固淮南根基（增兵 2,400、偏移 +14%）！',
      };
      break;
    }
    case 'w194_yuanshu_crown': {
      factions[player] = { ...factions[player], gold: factions[player].gold + 500 };
      if (playerCap) {
        cities[playerCap.id] = { ...playerCap, troops: playerCap.troops + 3500 };
      }
      for (const [k, rel] of Object.entries(diplomacy)) {
        if (rel.factions.includes('yuanshu')) {
          const nextScore = clamp(rel.score - 35, -100, 100);
          diplomacy[k] = {
            ...rel,
            score: nextScore,
            truceTurnsLeft: 0,
            status: nextScore <= -45 ? 'war' : 'hostile',
          };
        }
      }
      logText = {
        en: 'Yuan Shu proclaimed himself Emperor of Zhong (+500 Gold, +3,500 troops), outraging rival warlords (-35 relations)!',
        zh: '袁术于淮南僭号称帝（金 +500、御林军 +3,500），天下诸侯震怒（外交 -35）！',
      };
      break;
    }
    case 'w194_save_sunce': {
      const cost = Math.min(factions[player].gold, 160);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (generals.sunce) {
        generals.sunce = { ...generals.sunce, war: Math.min(100, generals.sunce.war + 3) };
      }
      chrono.trust = clamp(chrono.trust + 15, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 15, 0, 100);
      logText = {
        en: 'Chrono-Intervention! Zhou Tai’s guards shattered Xu Gong’s ambush — the Little Conqueror lives to march north (Sun Ce War +3, +15% Divergence)!',
        zh: '逆天改命！周泰率护卫反斩许贡刺客，江东小霸王安然无恙（孙策武力 +3、偏移 +15%）！',
      };
      break;
    }
    case 'w194_wu_fortify': {
      if (playerCap) {
        cities[playerCap.id] = { ...playerCap, troops: playerCap.troops + 2000 };
      }
      chrono.suspicion = clamp(chrono.suspicion - 6, 0, 100);
      logText = {
        en: 'Expanded Jiangdong’s river shipyards (+2,000 marines, -6 Suspicion).',
        zh: '扩建江东水师船坞，增兵 2,000、猜忌 -6。',
      };
      break;
    }
    case 'w194_lubu_heed_chengong': {
      const cost = Math.min(factions[player].gold, 150);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (playerCap) {
        cities[playerCap.id] = {
          ...playerCap,
          troops: playerCap.troops + 2600,
          drill: clamp(playerCap.drill + 14, 0, 100),
        };
      }
      for (const g of Object.values(generals)) {
        if (g.faction === player && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 15, 0, 100) };
        }
      }
      chrono.trust = clamp(chrono.trust + 12, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 14, 0, 100);
      logText = {
        en: 'Lü Bu heeded Chen Gong & expanded Gao Shun’s Camp-Breakers (+2,600 troops, +14 Drill, +15 Loyalty)!',
        zh: '吕布终纳陈宫良策、大扩高顺陷阵营！（增兵 2,600、练度 +14、全将忠诚 +15）！',
      };
      break;
    }
    case 'w194_lubu_raid': {
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 350,
        food: factions[player].food + 350,
      };
      logText = {
        en: 'Flying cavalry raided the plains (+350 Gold, +350 Food).',
        zh: '飞骑奔袭中原夺得金 350、粮 350。',
      };
      break;
    }
    case 'w194_zhanglu_charity_houses': {
      const cost = Math.min(factions[player].gold, 140);
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold - cost,
        food: factions[player].food + 300,
      };
      if (playerCap) {
        cities[playerCap.id] = {
          ...playerCap,
          troops: playerCap.troops + 2500,
          support: clamp(playerCap.support + 14, 0, 100),
        };
      }
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 12, 0, 100);
      logText = {
        en: 'Zhang Lu heeded Yan Pu and opened roadside Charity Houses across Hanzhong (+2,500 militia, +14 Support, +300 Food)!',
        zh: '张鲁依阎圃之策广设义舍，汉中百姓归心（义兵 +2,500、民心 +14、军粮 +300）！',
      };
      break;
    }
    case 'w194_zhanglu_king_hanning': {
      factions[player] = { ...factions[player], gold: factions[player].gold + 260 };
      if (playerCap) {
        cities[playerCap.id] = {
          ...playerCap,
          troops: playerCap.troops + 3200,
          drill: clamp(playerCap.drill + 12, 0, 100),
        };
      }
      for (const [k, rel] of Object.entries(diplomacy)) {
        if (rel.factions.includes('zhanglu')) {
          const nextScore = clamp(rel.score - 20, -100, 100);
          diplomacy[k] = {
            ...rel,
            score: nextScore,
            status: nextScore <= -45 ? 'war' : nextScore <= -15 ? 'hostile' : rel.status,
          };
        }
      }
      chrono.divergence = clamp(chrono.divergence + 14, 0, 100);
      logText = {
        en: 'Zhang Lu proclaimed the Kingdom of Hanning (+3,200 troops, +12 Drill, +260 Gold), alarming neighboring warlords (-20 relations)!',
        zh: '张鲁自立为汉宁王（增兵 3,200、练度 +12、金 +260），四邻诸侯心生忌惮（关系 -20）！',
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
      activeEvent: null,
    },
    logText,
  };
}

export const WARLORDS_194_SCENARIO: ScenarioDefinition = {
  id: 'warlords_194',
  mode: 'grand_campaign',
  title: {
    en: 'Age of Warlords (194 AD)',
    zh: '群雄割据 · 兴平元年（194年）',
  },
  shortTitle: {
    en: '194 · Age of Warlords',
    zh: '194 · 群雄割据',
  },
  subtitle: {
    en: 'Early Stage · 10 Joinable Zhuhous · Independent Lü Bu, Little Conqueror Sun Ce, Celestial Master Zhang Lu, Yuan Shao, Cao Cao, Liu Bei & more!',
    zh: '汉末群雄 · 十路诸侯争锋 · 飞将吕布自立、小霸王孙策平江东、汉中张鲁五斗米道、袁曹刘表马腾共逐中原！',
  },
  eraLabel: {
    en: '194 AD · Xingping Year 1 · Age of Warlords',
    zh: '兴平元年 · 公元 194 年 · 群雄割据',
  },
  briefing: {
    en: `Dong Zhuo is dead and the empire has shattered into ten ambitious domains! Pledge to independent Lü Bu in Puyang, Little Conqueror Sun Ce in Jiangdong, Celestial Master Zhang Lu in Hanzhong, dominant Yuan Shao in Hebei, rising Cao Cao in Xuchang, Liu Bei in Xuzhou, or regional powers Liu Biao, Yuan Shu, Ma Teng, and Liu Zhang. Hold ${VICTORY_CITY_TARGET} cities to unify China.`,
    zh: `董卓伏诛，大汉彻底裂为群雄割据之局！十路诸侯任君择主：可佐濮阳自立的飞将吕布、横扫江东的小霸王孙策、据守汉中兴办义舍的张鲁、四世三公袁绍、雄图初显的曹操、入主徐州的刘备，以及刘表、袁术、马腾、刘璋！夺取 ${VICTORY_CITY_TARGET} 城即可一统天下。`,
  },
  historicalOutcome: {
    en: 'Historically, Cao Cao eliminated Lü Bu and Yuan Shu, defeated Yuan Shao at Guandu, and united the north while Sun Quan and Liu Bei forged the southern balance.',
    zh: '史实中曹操先后平定吕布、袁术并于官渡大破袁绍统一北方，孙权承父兄基业据江东，刘备辗转入蜀终成三分。',
  },
  estimatedMinutes: [180, 360],
  recommendedPlayers: {
    en: '1–10 Players · Early Grand Campaign',
    zh: '单人 / 多人联机 · 十路群雄全图长局',
  },
  startYear: 194,
  startSeason: 'spring',
  turnUnit: 'season',
  playableFactions: [
    'yuan',
    'wei',
    'lubu',
    'shu',
    'wu',
    'liubiao',
    'yuanshu',
    'mateng',
    'liuzhang',
    'zhanglu',
  ],
  activeCityIds: null,
  coverRulerIds: {
    yuan: 'yuanshao',
    wei: 'caocao',
    lubu: 'lubu',
    shu: 'liubei',
    wu: 'sunce',
    liubiao: 'liubiao',
    yuanshu: 'yuanshu',
    mateng: 'mateng',
    liuzhang: 'liuzhang',
    zhanglu: 'zhanglu',
  },
  factionOverrides: {
    wei: {
      name: { en: 'Cao Cao of Yanzhou', zh: '兖州曹操' },
      shortName: { en: 'Cao', zh: '曹' },
      rulerTitle: { en: 'Governor of Yanzhou', zh: '兖州牧 · 乱世枭雄' },
      advisorName: { en: 'Guo Jia', zh: '郭嘉' },
      advisorTitle: { en: 'Prodigy Strategist', zh: '鬼才军师' },
      difficulty: 'challenging',
      gold: 1020,
      food: 1120,
    },
    shu: {
      name: { en: 'Liu Bei of Xuzhou', zh: '徐州刘备' },
      shortName: { en: 'Liu Bei', zh: '刘' },
      rulerTitle: { en: 'Protector of Xuzhou', zh: '徐州牧 · 仁德之主' },
      advisorName: { en: 'Guan Yu', zh: '关羽' },
      advisorTitle: { en: 'Chief General', zh: '义弟统帅' },
      difficulty: 'hard',
      gold: 840,
      food: 960,
    },
    wu: {
      name: { en: 'Sun Ce of Jiangdong', zh: '江东孙策' },
      shortName: { en: 'Sun Ce', zh: '孙' },
      rulerName: { en: 'Sun Ce', zh: '孙策' },
      rulerTitle: { en: 'The Little Conqueror', zh: '讨逆将军 · 江东小霸王' },
      advisorName: { en: 'Zhou Yu', zh: '周瑜' },
      advisorTitle: { en: 'Grand Commander', zh: '美周郎 · 大都督' },
      difficulty: 'challenging',
      gold: 1040,
      food: 1080,
    },
  },
  cityOverrides: {
    // Yuan Shao (North powerhouse)
    ye: { owner: 'yuan', troops: 13500, defense: 4, farming: 4, trade: 4, isCapital: true },
    jinyang: { owner: 'yuan', troops: 8500, defense: 3, farming: 2, trade: 2, isCapital: false },
    beihai: { owner: 'yuan', troops: 7500, defense: 2, farming: 2, trade: 2, isCapital: false },
    // Cao Cao (Central Plains)
    xuchang: { owner: 'wei', troops: 12000, defense: 3, farming: 4, trade: 4, isCapital: true },
    luoyang: { owner: 'wei', troops: 9000, defense: 4, farming: 3, trade: 3, isCapital: false },
    // Lü Bu (Independent warlord in Puyang!)
    puyang: { owner: 'lubu', troops: 12500, defense: 4, farming: 3, trade: 3, drill: 82, isCapital: true },
    // Liu Bei (Xuzhou)
    xiapi: { owner: 'shu', troops: 10500, defense: 4, farming: 3, trade: 3, drill: 74, isCapital: true },
    // Sun Ce (Jiangdong blitz!)
    jianye: { owner: 'wu', troops: 11500, defense: 4, farming: 4, trade: 4, drill: 76, isCapital: true },
    wu: { owner: 'wu', troops: 7500, defense: 2, farming: 3, trade: 3, isCapital: false },
    kuaiji: { owner: 'wu', troops: 7000, defense: 2, farming: 3, trade: 3, isCapital: false },
    lujiang: { owner: 'wu', troops: 7500, defense: 3, farming: 2, trade: 3, isCapital: false },
    // Liu Biao (Jingzhou)
    xiangyang: { owner: 'liubiao', troops: 11000, defense: 4, farming: 3, trade: 3, isCapital: true },
    jiangling: { owner: 'liubiao', troops: 9000, defense: 3, farming: 3, trade: 3, isCapital: false },
    jiangxia: { owner: 'liubiao', troops: 7500, defense: 3, farming: 3, trade: 3, isCapital: false },
    changsha: { owner: 'liubiao', troops: 7500, defense: 3, farming: 3, trade: 3, isCapital: false },
    wuling: { owner: 'liubiao', troops: 5500, defense: 2, farming: 2, trade: 2, isCapital: false },
    // Yuan Shu (Huainan & Nanyang)
    hefei: { owner: 'yuanshu', troops: 10500, defense: 4, farming: 3, trade: 3, isCapital: true },
    wan: { owner: 'yuanshu', troops: 8000, defense: 3, farming: 3, trade: 3, isCapital: false },
    chaisang: { owner: 'yuanshu', troops: 7000, defense: 3, farming: 3, trade: 3, isCapital: false },
    // Ma Teng (Xiliang)
    tianshui: { owner: 'mateng', troops: 10000, defense: 3, farming: 2, trade: 2, drill: 78, isCapital: true },
    wuwei: { owner: 'mateng', troops: 8000, defense: 2, farming: 2, trade: 2, drill: 76, isCapital: false },
    // Liu Zhang (Yizhou)
    chengdu: { owner: 'liuzhang', troops: 11500, defense: 4, farming: 4, trade: 4, isCapital: true },
    jiange: { owner: 'liuzhang', troops: 6500, defense: 5, farming: 1, trade: 1, isCapital: false },
    jiangzhou: { owner: 'liuzhang', troops: 7000, defense: 3, farming: 3, trade: 3, isCapital: false },
    yongan: { owner: 'liuzhang', troops: 5500, defense: 3, farming: 2, trade: 2, isCapital: false },
    // Zhang Lu (Hanzhong & Eastern Commanderies)
    hanzhong: { owner: 'zhanglu', troops: 9500, defense: 4, farming: 3, trade: 3, drill: 72, isCapital: true },
    shangyong: { owner: 'zhanglu', troops: 6000, defense: 3, farming: 2, trade: 2, isCapital: false },
    // Neutral imperial west & borderlands
    changan: { owner: 'neutral', troops: 7000, defense: 4, isCapital: false },
    tongguan: { owner: 'neutral', troops: 5000, defense: 4, isCapital: false },
    chencang: { owner: 'neutral', troops: 5000, defense: 3, isCapital: false },
    jianning: { owner: 'neutral', troops: 5500, defense: 2, isCapital: false },
    jianan: { owner: 'neutral', troops: 5000, defense: 2, isCapital: false },
  },
  heroPlacements: {
    // Yuan Shao
    yuanshao: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 100 },
    yanliang: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 95 },
    wenchou: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 95 },
    tianfeng: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 92 },
    zhanghe: { faction: 'yuan', cityId: 'jinyang', status: 'active', level: 3, loyalty: 90 },
    zhenji: { faction: 'yuan', cityId: 'ye', status: 'active', level: 2, loyalty: 88 },
    // Cao Cao
    caocao: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 4, loyalty: 100 },
    guojia: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 98 },
    xiahoudun: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 98 },
    dianwei: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 98 },
    xuchu: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 96 },
    caoren: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 3, loyalty: 98 },
    xiahouyuan: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 3, loyalty: 96 },
    caohong: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 2, loyalty: 95 },
    yuejin: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 2, loyalty: 92 },
    yujin: { faction: 'wei', cityId: 'luoyang', status: 'active', level: 2, loyalty: 92 },
    // Lü Bu (Independent Zhuhou!)
    lubu: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 4, loyalty: 100 },
    diaochan: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 3, loyalty: 95 },
    zhangliao: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 3, loyalty: 92 },
    chengong: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 3, loyalty: 92 },
    gaoshun: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 3, loyalty: 98 },
    zangba: { faction: 'lubu', cityId: 'puyang', status: 'active', level: 2, loyalty: 86 },
    // Liu Bei (Xuzhou — Tao Qian’s legacy & Mi Zhu’s backing)
    liubei: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 3, loyalty: 100 },
    guanyu: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 4, loyalty: 100 },
    zhangfei: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 3, loyalty: 100 },
    zhaoyun: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 3, loyalty: 96 },
    mizhu: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 2, loyalty: 96 },
    liaohua: { faction: 'shu', cityId: 'xiapi', status: 'active', level: 2, loyalty: 92 },
    // Sun Ce (Jiangdong)
    sunce: { faction: 'wu', cityId: 'jianye', status: 'active', level: 4, loyalty: 100 },
    zhouyu: { faction: 'wu', cityId: 'jianye', status: 'active', level: 3, loyalty: 100 },
    taishici: { faction: 'wu', cityId: 'jianye', status: 'active', level: 3, loyalty: 94 },
    chengpu: { faction: 'wu', cityId: 'lujiang', status: 'active', level: 3, loyalty: 96 },
    huanggai: { faction: 'wu', cityId: 'lujiang', status: 'active', level: 3, loyalty: 96 },
    zhoutai: { faction: 'wu', cityId: 'wu', status: 'active', level: 2, loyalty: 94 },
    sunquan: { faction: 'wu', cityId: 'wu', status: 'active', level: 2, loyalty: 100 },
    xiaoqiao: { faction: 'wu', cityId: 'jianye', status: 'active', level: 2, loyalty: 96 },
    // Liu Biao
    liubiao: { faction: 'liubiao', cityId: 'xiangyang', status: 'active', level: 2, loyalty: 100 },
    kuailiang: { faction: 'liubiao', cityId: 'xiangyang', status: 'active', level: 2, loyalty: 94 },
    wenpin: { faction: 'liubiao', cityId: 'jiangling', status: 'active', level: 3, loyalty: 94 },
    huangzhong: { faction: 'liubiao', cityId: 'changsha', status: 'active', level: 3, loyalty: 90 },
    weiyan: { faction: 'liubiao', cityId: 'changsha', status: 'active', level: 2, loyalty: 85 },
    // Yuan Shu
    yuanshu: { faction: 'yuanshu', cityId: 'hefei', status: 'active', level: 2, loyalty: 100 },
    jiling: { faction: 'yuanshu', cityId: 'hefei', status: 'active', level: 3, loyalty: 95 },
    // Ma Teng
    mateng: { faction: 'mateng', cityId: 'tianshui', status: 'active', level: 3, loyalty: 100 },
    machao: { faction: 'mateng', cityId: 'tianshui', status: 'active', level: 3, loyalty: 100 },
    hansui: { faction: 'mateng', cityId: 'wuwei', status: 'active', level: 3, loyalty: 82 },
    pangde: { faction: 'mateng', cityId: 'wuwei', status: 'active', level: 3, loyalty: 96 },
    // Liu Zhang
    liuzhang: { faction: 'liuzhang', cityId: 'chengdu', status: 'active', level: 2, loyalty: 100 },
    yanyan: { faction: 'liuzhang', cityId: 'jiangzhou', status: 'active', level: 3, loyalty: 94 },
    fazheng: { faction: 'liuzhang', cityId: 'chengdu', status: 'active', level: 2, loyalty: 82 },
    liyan: { faction: 'liuzhang', cityId: 'yongan', status: 'active', level: 2, loyalty: 88 },
    huojun: { faction: 'liuzhang', cityId: 'jiange', status: 'active', level: 2, loyalty: 90 },
    // Zhang Lu (Hanzhong)
    zhanglu: { faction: 'zhanglu', cityId: 'hanzhong', status: 'active', level: 3, loyalty: 100 },
    yanpu: { faction: 'zhanglu', cityId: 'hanzhong', status: 'active', level: 2, loyalty: 96 },
    // Neutral defenders
    menghuo: { faction: 'neutral', cityId: 'jianning', status: 'active', level: 2, loyalty: 85 },
    yanbaihu: { faction: 'neutral', cityId: 'jianan', status: 'active', level: 2, loyalty: 80 },
    // Wandering legends across 194 AD China
    jiaxu: { faction: 'neutral', cityId: 'changan', status: 'wandering', level: 3, loyalty: 75 },
    xuhuang: { faction: 'neutral', cityId: 'luoyang', status: 'wandering', level: 3, loyalty: 75 },
    simayi: { faction: 'neutral', cityId: 'luoyang', status: 'wandering', level: 2, loyalty: 75 },
    zhugeliang: { faction: 'neutral', cityId: 'xiangyang', status: 'wandering', level: 2, loyalty: 75 },
    pangtong: { faction: 'neutral', cityId: 'xiangyang', status: 'wandering', level: 2, loyalty: 75 },
    ganning: { faction: 'neutral', cityId: 'jiangxia', status: 'wandering', level: 3, loyalty: 75 },
    lumeng: { faction: 'neutral', cityId: 'jianye', status: 'wandering', level: 2, loyalty: 75 },
    luxun: { faction: 'neutral', cityId: 'wu', status: 'wandering', level: 2, loyalty: 75 },
    lingtong: { faction: 'neutral', cityId: 'kuaiji', status: 'wandering', level: 2, loyalty: 75 },
    heqi: { faction: 'neutral', cityId: 'kuaiji', status: 'wandering', level: 2, loyalty: 75 },
    sunshangxiang: { faction: 'neutral', cityId: 'wu', status: 'wandering', level: 2, loyalty: 75 },
    huatuo: { faction: 'neutral', cityId: 'hefei', status: 'wandering', level: 2, loyalty: 75 },
    mengda: { faction: 'neutral', cityId: 'shangyong', status: 'wandering', level: 2, loyalty: 75 },
  },
  diplomacyOverrides: {
    'lubu-wei': { score: -75, status: 'war', truceTurnsLeft: 0 },
    'lubu-shu': { score: -20, status: 'hostile', truceTurnsLeft: 0 },
    'shu-yuanshu': { score: -50, status: 'war', truceTurnsLeft: 0 },
    'wu-yuanshu': { score: -35, status: 'hostile', truceTurnsLeft: 0 },
    'liubiao-wu': { score: -55, status: 'war', truceTurnsLeft: 0 },
    'wei-yuan': { score: 20, status: 'truce', truceTurnsLeft: 2 },
    'yuan-yuanshu': { score: -55, status: 'war', truceTurnsLeft: 0 },
    'shu-wei': { score: -35, status: 'hostile', truceTurnsLeft: 0 },
    'liuzhang-zhanglu': { score: -65, status: 'war', truceTurnsLeft: 0 },
  },
  victory: {
    maxTurns: null,
    cityCountTarget: VICTORY_CITY_TARGET,
    objectiveCityIds: [],
    summary: {
      en: `Hold ${VICTORY_CITY_TARGET} of 32 cities or eliminate all 9 rival zhuhous to unify China.`,
      zh: `据有 32 城中之 ${VICTORY_CITY_TARGET} 城，或覆灭其余九路诸侯即可一统天下。`,
    },
  },
  features: {
    enableTechResearch: true,
    enableCitySpecialties: true,
    enableWanderingHeroes: true,
    enableGrandCoalition: true,
    startingLoadoutChoices: [],
    startingLoadoutPickCount: 0,
  },
  reinforcementWaves: [],
  introChronicle: (faction) => ({
    en: `194 AD (Xingping Year 1) — The Age of Warlords erupts! Advising ${faction.rulerName.en} of ${faction.name.en} among 10 rival zhuhous, you vow to reshape history and unite ${VICTORY_CITY_TARGET} commanderies under one banner!`,
    zh: `兴平元年（194年）春——群雄割据大幕拉开！你投效${faction.name.zh}${faction.rulerName.zh}，置身十路诸侯角逐中原之乱世，誓夺 ${VICTORY_CITY_TARGET} 城一统天下！`,
  }),
  pickStoryEvent: pickWarlords194StoryEvent,
  resolveStoryEvent: resolveWarlords194StoryEvent,
};
