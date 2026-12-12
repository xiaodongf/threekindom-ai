import { VICTORY_CITY_TARGET } from '../data.js';
import type { GameState, LocalizedText, PlayableFactionId, StoryEvent } from '../types.js';
import type { ScenarioDefinition, ScenarioStoryResolution } from './types.js';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickCoalition190StoryEvent(state: GameState): StoryEvent | null {
  if (state.activeEvent) return null;
  const { turn, playerFaction, chrono } = state;

  // Turn 2: Sishui & Hulao Pass Clash
  if (turn === 2 && !chrono.triggeredEventIds.includes('c190_hulao_pass')) {
    if (playerFaction === 'dong') {
      return {
        id: 'c190_hulao_pass',
        kind: 'fated_crisis',
        heroId: 'lubu',
        title: {
          en: 'Coalition Vanguard at Hulao Pass (虎牢关大战)',
          zh: '虎牢关告警：关东联军压境！',
        },
        subtitle: {
          en: '190 AD · Dong Zhuo’s Imperial Defense',
          zh: '初平元年 · 十八路诸侯讨董',
        },
        body: {
          en: 'Yuan Shao’s coalition pushes toward Luoyang! Hua Xiong and Lü Bu stand eager before Hulao Pass. History remembers Dong Zhuo panicking, burning Luoyang, and fleeing to Chang’an — will you hold the Eastern Capital instead?',
          zh: '袁绍盟军兵临虎牢关！华雄、吕布请战出关。史书中董卓畏敌焚毁洛阳西迁长安——此番你可愿力守东都？',
        },
        choices: [
          {
            id: 'c190_dong_hold_luoyang',
            label: { en: 'Unleash Lü Bu & Hold Luoyang Firmly', zh: '遣吕布死守虎牢，保洛阳不焚！' },
            desc: {
              en: '+2,800 Xiliang elite troops & +12 Drill at Luoyang, +10% Divergence, +10 Trust.',
              zh: '洛阳增兵 2,800、练度 +12，历史偏移 +10%，主公信任 +10。',
            },
          },
          {
            id: 'c190_dong_plunder_west',
            label: { en: 'Strip Luoyang’s Treasuries for Chang’an', zh: '搜刮洛阳府库充实关中军资' },
            desc: {
              en: '+450 Gold & +350 Food, but Luoyang Support -15 and Court Suspicion +8.',
              zh: '军资 +450 金、+350 粮，然洛阳民心 -15、朝堂猜忌 +8。',
            },
          },
        ],
      };
    }

    return {
      id: 'c190_hulao_pass',
      kind: 'fated_crisis',
      heroId:
        playerFaction === 'shu'
          ? 'guanyu'
          : playerFaction === 'wu'
            ? 'sunjian'
            : playerFaction === 'kongrong'
              ? 'kongrong'
              : playerFaction === 'taoqian'
                ? 'taoqian'
                : playerFaction === 'zhanglu'
                  ? 'zhanglu'
                  : 'yuanshao',
      title: {
        en: 'Warriors Before Hulao Pass (虎牢关战吕布)',
        zh: '虎牢关前：联军共拒西凉悍将',
      },
      subtitle: {
        en: '190 AD · Coalition Against Dong Zhuo',
        zh: '初平元年 · 讨董联军风云',
      },
      body: {
        en: 'Dong Zhuo’s iron cavalry holds the passes before Luoyang while coalition lords bicker over supplies. Seizing the initiative now can rally prestige across the Central Plains!',
        zh: '董卓西凉铁骑雄踞虎牢、汜水二关，关东诸侯却各怀鬼胎、观望不前。此刻若能率先建功，必扬名天下！',
      },
      choices: [
        {
          id: 'c190_coalition_vanguard',
          label: { en: 'Lead the Vanguard Assault (-140 Gold)', zh: '请缨先登，重赏勇士（耗 140 金）' },
          desc: {
            en: '+2,400 troops & +12 Drill at your capital; +10 Trust and +12 Loyalty for active heroes.',
            zh: '本阵增兵 2,400、练度 +12，主公信任 +10，麾下众将忠诚 +12。',
          },
          goldCost: 140,
        },
        {
          id: 'c190_coalition_conserve',
          label: { en: 'Conserve Forces & Stockpile Grain', zh: '稳守观变，囤积粮草以待时机' },
          desc: {
            en: '+300 Gold & +350 Food to prepare for the post-coalition scramble.',
            zh: '储蓄军饷 +300 金、军粮 +350，静待联军瓦解后图霸中原。',
          },
        },
      ],
    };
  }

  // Turn 4: Wang Yun's Chain Plot (Diaochan & Lü Bu)
  if (
    turn === 4 &&
    !chrono.triggeredEventIds.includes('c190_chain_plot') &&
    state.generals.lubu?.faction === 'dong' &&
    state.generals.lubu?.status === 'active'
  ) {
    if (playerFaction === 'dong') {
      return {
        id: 'c190_chain_plot',
        kind: 'fated_crisis',
        heroId: 'diaochan',
        title: {
          en: 'Chrono-Alert: Wang Yun’s Chain Plot (王允连环计)!',
          zh: '先知预警：王允施展貂蝉连环计！',
        },
        subtitle: {
          en: '191–192 AD · Fatal Palace Conspiracy',
          zh: '穿越天机 · 长安宫门杀局预警',
        },
        body: {
          en: 'Minister Wang Yun secretly promised his foster daughter Diaochan to BOTH Dong Zhuo and Lü Bu! You know from history that jealousy over Diaochan will drive Lü Bu to assassinate Dong Zhuo at the palace gate.',
          zh: '司徒王允暗将歌姬貂蝉同时许配吕布与董卓！你深知史书结局：父子反目后，吕布将在长安宫门亲手斩杀董卓！',
        },
        choices: [
          {
            id: 'c190_dong_gift_diaochan',
            label: { en: 'Expose Wang Yun & Wed Diaochan to Lü Bu (-180 Gold)', zh: '识破王允毒计，厚礼赐貂蝉予吕布（耗 180 金）' },
            desc: {
              en: 'Avert assassination! Lü Bu Loyalty -> 100, Trust +14, Divergence +16%!',
              zh: '彻底化解杀身之祸！吕布忠诚升至 100、主公信任 +14、历史偏移 +16%！',
            },
            goldCost: 180,
          },
          {
            id: 'c190_dong_ignore_warning',
            label: { en: 'Keep Diaochan & Tighten Palace Guard', zh: '不听劝谏，自纳貂蝉严加戒备' },
            desc: {
              en: 'Lü Bu’s Loyalty plunges (-30) and Dong Zhuo’s court trembles, but Suspicion -8.',
              zh: '吕布心生怨恨（忠诚 -30），然朝堂猜忌 -8。',
            },
          },
        ],
      };
    }

    return {
      id: 'c190_chain_plot',
      kind: 'what_if',
      heroId: 'diaochan',
      title: {
        en: 'Whispers from the Capital: The Chain Plot (长安连环计)',
        zh: '长安密报：王允暗行连环计',
      },
      subtitle: {
        en: '191–192 AD · Fracture in Dong Zhuo’s Court',
        zh: '初平二年 · 西凉内部生变',
      },
      body: {
        en: 'Secret couriers report Minister Wang Yun is driving a wedge between Dong Zhuo and his fearsome champion Lü Bu using Diaochan. Secretly aiding the plot could shatter Sili from within!',
        zh: '细作密报：司徒王允正以貂蝉离间董卓与吕布父子！若暗中遣使助推此计，或可令吕布反戈、西凉军不战自乱！',
      },
      choices: [
        {
          id: 'c190_fund_chain_plot',
          label: { en: 'Secretly Fund Wang Yun’s Agents (-220 Gold)', zh: '重金密助王允内应（耗 220 金）' },
          desc: {
            en: 'Lü Bu’s loyalty to Dong Zhuo collapses (-35) and Dong Zhuo’s capital loses 2,200 troops!',
            zh: '离间大成！吕布对董卓忠诚暴跌 35，董卓都城守军动乱减员 2,200！',
          },
          goldCost: 220,
        },
        {
          id: 'c190_prepare_arms',
          label: { en: 'Focus on Your Own Armies Instead', zh: '专心整军经武，静待其变' },
          desc: {
            en: '+1 Innovation Point & +180 Food.',
            zh: '获得 +1 科技灵感与 +180 军粮。',
          },
        },
      ],
    };
  }

  return null;
}

function resolveCoalition190StoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const player = state.playerFaction;
  const factions = { ...state.factions };
  const cities = { ...state.cities };
  const generals = { ...state.generals };
  const chrono = { ...state.chrono };

  const playerCap =
    Object.values(cities).find((c) => c.owner === player && c.isCapital) ??
    Object.values(cities).find((c) => c.owner === player);

  let logText: LocalizedText | null = null;

  switch (choiceId) {
    case 'c190_dong_hold_luoyang': {
      const target = cities.luoyang?.owner === 'dong' ? cities.luoyang : playerCap;
      if (target) {
        cities[target.id] = {
          ...target,
          troops: target.troops + 2800,
          drill: clamp(target.drill + 12, 0, 100),
        };
      }
      chrono.divergence = clamp(chrono.divergence + 10, 0, 100);
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Dong Zhuo refused to burn Luoyang! Lü Bu’s garrison swelled (+2,800 troops, +12 Drill, +10% Divergence).',
        zh: '董卓依策力守洛阳不焚！虎牢精骑增兵 2,800、练度 +12，历史偏移 +10%。',
      };
      break;
    }
    case 'c190_dong_plunder_west': {
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 450,
        food: factions[player].food + 350,
      };
      if (cities.luoyang?.owner === player) {
        cities.luoyang = { ...cities.luoyang, support: clamp(cities.luoyang.support - 15, 0, 100) };
      }
      chrono.suspicion = clamp(chrono.suspicion + 8, 0, 100);
      logText = {
        en: 'Seized imperial treasuries (+450 Gold, +350 Food), though Luoyang’s citizens cursed the tyranny (-15 Support).',
        zh: '搜刮东都府库获金 450、粮 350，然洛阳民怨大起（民心 -15）。',
      };
      break;
    }
    case 'c190_coalition_vanguard': {
      const cost = Math.min(factions[player].gold, 140);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (playerCap) {
        cities[playerCap.id] = {
          ...playerCap,
          troops: playerCap.troops + 2400,
          drill: clamp(playerCap.drill + 12, 0, 100),
        };
      }
      for (const g of Object.values(generals)) {
        if (g.faction === player && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 12, 0, 100) };
        }
      }
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Stepped forward as the Coalition vanguard! (+2,400 troops, +12 Drill, +12 Hero Loyalty).',
        zh: '率先请缨讨董，天下归心！（增兵 2,400、练度 +12、全将忠诚 +12）。',
      };
      break;
    }
    case 'c190_coalition_conserve': {
      factions[player] = {
        ...factions[player],
        gold: factions[player].gold + 300,
        food: factions[player].food + 350,
      };
      logText = {
        en: 'Stockpiled war chests (+300 Gold, +350 Food) while rival warlords bled before Hulao Pass.',
        zh: '稳守观变、囤积粮饷（金 +300、粮 +350），坐待中原风云再起。',
      };
      break;
    }
    case 'c190_dong_gift_diaochan': {
      const cost = Math.min(factions[player].gold, 180);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (generals.lubu) {
        generals.lubu = { ...generals.lubu, loyalty: 100 };
      }
      if (generals.diaochan) {
        generals.diaochan = { ...generals.diaochan, loyalty: 92 };
      }
      chrono.trust = clamp(chrono.trust + 14, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 16, 0, 100);
      logText = {
        en: 'Chrono-Intervention! Exposed Wang Yun’s Chain Plot and wed Diaochan to Lü Bu — the Flying General swears unbreakable loyalty!',
        zh: '逆天改命！揭破王允连环计并赐貂蝉予吕布，温侯感恩涕零誓死效忠（忠诚 100，偏移 +16%）！',
      };
      break;
    }
    case 'c190_dong_ignore_warning': {
      if (generals.lubu) {
        generals.lubu = { ...generals.lubu, loyalty: clamp(generals.lubu.loyalty - 30, 15, 100) };
      }
      chrono.suspicion = clamp(chrono.suspicion - 8, 0, 100);
      logText = {
        en: 'Dong Zhuo dismissed your warning; Lü Bu glares in bitter resentment (-30 Loyalty).',
        zh: '董卓不纳忠言，吕布满怀怨恨（忠诚 -30），长安隐患深埋。',
      };
      break;
    }
    case 'c190_fund_chain_plot': {
      const cost = Math.min(factions[player].gold, 220);
      factions[player] = { ...factions[player], gold: factions[player].gold - cost };
      if (generals.lubu) {
        generals.lubu = { ...generals.lubu, loyalty: clamp(generals.lubu.loyalty - 35, 10, 100) };
      }
      const dongCap =
        cities.luoyang?.owner === 'dong'
          ? cities.luoyang
          : Object.values(cities).find((c) => c.owner === 'dong');
      if (dongCap) {
        cities[dongCap.id] = { ...dongCap, troops: Math.max(2000, dongCap.troops - 2200) };
      }
      logText = {
        en: 'Secretly fueled Wang Yun’s Chain Plot! Lü Bu’s loyalty to Dong Zhuo plummeted (-35) and Sili garrison fell into chaos (-2,200 troops)!',
        zh: '暗助连环计得手！吕布与董卓彻底生隙（忠诚 -35），西凉主力内乱损兵 2,200！',
      };
      break;
    }
    case 'c190_prepare_arms': {
      chrono.innovationPoints += 1;
      factions[player] = { ...factions[player], food: factions[player].food + 180 };
      logText = {
        en: 'Focused on logistics and workshop innovation (+1 Innovation, +180 Food).',
        zh: '专心整军研器，获得 +1 科技灵感与 +180 军粮。',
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
      chrono: {
        ...chrono,
        triggeredEventIds: [...chrono.triggeredEventIds, state.activeEvent?.id ?? choiceId],
      },
      activeEvent: null,
    },
    logText,
  };
}

const COALITION_MEMBERS: PlayableFactionId[] = [
  'yuan',
  'wei',
  'shu',
  'wu',
  'yuanshu',
  'mateng',
  'taoqian',
  'kongrong',
];

function buildCoalition190Diplomacy(): Record<
  string,
  { score: number; status: 'war' | 'hostile' | 'neutral' | 'truce' | 'allied'; truceTurnsLeft: number }
> {
  const ov: Record<
    string,
    { score: number; status: 'war' | 'hostile' | 'neutral' | 'truce' | 'allied'; truceTurnsLeft: number }
  > = {};
  for (const m of COALITION_MEMBERS) {
    const k = ['dong', m].sort().join('-');
    ov[k] = { score: -85, status: 'war', truceTurnsLeft: 0 };
  }
  for (let i = 0; i < COALITION_MEMBERS.length; i++) {
    for (let j = i + 1; j < COALITION_MEMBERS.length; j++) {
      const k = [COALITION_MEMBERS[i], COALITION_MEMBERS[j]].sort().join('-');
      ov[k] = { score: 30, status: 'truce', truceTurnsLeft: 3 };
    }
  }
  // Historical early rivalries & friendships
  ov['yuan-yuanshu'] = { score: -25, status: 'hostile', truceTurnsLeft: 0 };
  ov['liubiao-wu'] = { score: -35, status: 'hostile', truceTurnsLeft: 0 };
  ov['liubiao-yuanshu'] = { score: -30, status: 'hostile', truceTurnsLeft: 0 };
  ov['liuzhang-zhanglu'] = { score: -35, status: 'hostile', truceTurnsLeft: 0 };
  ov['kongrong-shu'] = { score: 45, status: 'truce', truceTurnsLeft: 4 };
  ov['shu-taoqian'] = { score: 45, status: 'truce', truceTurnsLeft: 4 };
  ov['kongrong-taoqian'] = { score: 40, status: 'truce', truceTurnsLeft: 4 };
  return ov;
}

export const COALITION_190_SCENARIO: ScenarioDefinition = {
  id: 'coalition_190',
  mode: 'grand_campaign',
  title: {
    en: 'Coalition Against Dong Zhuo (190 AD)',
    zh: '讨伐董卓 · 十八路诸侯（190年）',
  },
  shortTitle: {
    en: '190 · Anti-Dong Zhuo',
    zh: '190 · 讨伐董卓',
  },
  subtitle: {
    en: 'Early Stage · 12 Joinable Zhuhous · Join Dong Zhuo, Yuan Shao, Sun Jian, Tao Qian, Kong Rong, Zhang Lu, Ma Teng, or rising Cao Cao & Liu Bei!',
    zh: '汉末初期 · 十二路诸侯任选投效 · 辅佐董卓、袁绍、孙坚、陶谦、孔融、张鲁、马腾，或助草创曹刘崛起！',
  },
  eraLabel: {
    en: '190 AD · Chuping Year 1 · Coalition Era',
    zh: '初平元年 · 公元 190 年 · 讨董风云',
  },
  briefing: {
    en: `Dong Zhuo has seized Luoyang and Emperor Xian with Lü Bu at his side, sparking the great Coalition of Warlords! Choose from 12 early-stage zhuhous across all 32 cities — rally the coalition, defend Xuzhou with Tao Qian, safeguard Beihai with Kong Rong, preach the Five Pecks of Rice in Hanzhong with Zhang Lu, or rewrite history by saving Dong Zhuo’s empire! Hold ${VICTORY_CITY_TARGET} cities to unify China.`,
    zh: `董卓挟天子据洛阳、吕布耀武虎牢关，天下诸侯共举义旗！十二路初期诸侯任君择主：可佐袁绍盟主、江东猛虎孙坚、徐州陶谦、北海孔融、汉中张鲁、荆州刘表、西凉马腾，可助尚在草创的曹操刘备，亦可逆天改命辅佐董卓化解连环计！据有 ${VICTORY_CITY_TARGET} 城即可一统华夏。`,
  },
  historicalOutcome: {
    en: 'Historically, the coalition fractured after Dong Zhuo burned Luoyang and fled to Chang’an, plunging China into a decade of multi-warlord civil war.',
    zh: '史实中董卓焚洛阳迁长安，讨董联盟旋即瓦解，天下由此陷入长达十余年的群雄混战。',
  },
  estimatedMinutes: [180, 360],
  recommendedPlayers: {
    en: '1–12 Players · Early Grand Campaign',
    zh: '单人 / 多人联机 · 十二诸侯全图长局',
  },
  startYear: 190,
  startSeason: 'spring',
  turnUnit: 'season',
  playableFactions: [
    'dong',
    'yuan',
    'wei',
    'shu',
    'wu',
    'liubiao',
    'yuanshu',
    'mateng',
    'liuzhang',
    'taoqian',
    'kongrong',
    'zhanglu',
  ],
  activeCityIds: null,
  coverRulerIds: {
    dong: 'dongzhuo',
    yuan: 'yuanshao',
    wei: 'caocao',
    shu: 'liubei',
    wu: 'sunjian',
    liubiao: 'liubiao',
    yuanshu: 'yuanshu',
    mateng: 'mateng',
    liuzhang: 'liuzhang',
    taoqian: 'taoqian',
    kongrong: 'kongrong',
    zhanglu: 'zhanglu',
  },
  factionOverrides: {
    wei: {
      name: { en: 'Cao Cao of Chenliu', zh: '陈留曹操' },
      shortName: { en: 'Cao', zh: '曹' },
      rulerTitle: { en: 'Champion of the Coalition', zh: '奋武将军 · 讨董先锋' },
      advisorName: { en: 'Xiahou Dun', zh: '夏侯惇' },
      advisorTitle: { en: 'Chief Commander', zh: '司马大将' },
      difficulty: 'challenging',
      gold: 960,
      food: 1060,
    },
    shu: {
      name: { en: 'Liu Bei of Pingyuan', zh: '平原刘备' },
      shortName: { en: 'Liu Bei', zh: '刘' },
      rulerTitle: { en: 'Prefect of Pingyuan', zh: '平原相 · 汉室宗亲' },
      advisorName: { en: 'Guan Yu', zh: '关羽' },
      advisorTitle: { en: 'Sworn Brother', zh: '义弟猛将' },
      difficulty: 'hard',
      gold: 800,
      food: 900,
    },
    wu: {
      name: { en: 'Sun Jian of Changsha', zh: '长沙孙坚' },
      shortName: { en: 'Sun Jian', zh: '孙' },
      rulerName: { en: 'Sun Jian', zh: '孙坚' },
      rulerTitle: { en: 'Tiger of Jiangdong', zh: '破虏将军 · 江东猛虎' },
      advisorName: { en: 'Cheng Pu', zh: '程普' },
      advisorTitle: { en: 'Veteran Commander', zh: '江东老将' },
      difficulty: 'challenging',
      gold: 960,
      food: 1020,
    },
    liuzhang: {
      name: { en: 'Liu Yan of Yizhou', zh: '益州刘焉' },
      shortName: { en: 'Liu Yan', zh: '益' },
      rulerName: { en: 'Liu Yan', zh: '刘焉' },
      rulerTitle: { en: 'Governor of Yizhou', zh: '益州牧 · 巴蜀之主' },
      advisorName: { en: 'Yan Yan', zh: '严颜' },
      advisorTitle: { en: 'Senior General', zh: '巴郡老将' },
    },
  },
  cityOverrides: {
    // Dong Zhuo (Sili heartland)
    luoyang: { owner: 'dong', troops: 14500, defense: 4, farming: 4, trade: 4, isCapital: true },
    changan: { owner: 'dong', troops: 11000, defense: 4, farming: 3, trade: 3, isCapital: false },
    tongguan: { owner: 'dong', troops: 7500, defense: 4, farming: 1, trade: 1, isCapital: false },
    chencang: { owner: 'dong', troops: 6500, defense: 4, farming: 1, trade: 1, isCapital: false },
    // Yuan Shao (Hebei)
    ye: { owner: 'yuan', troops: 12500, defense: 3, farming: 4, trade: 4, isCapital: true },
    jinyang: { owner: 'yuan', troops: 8000, defense: 3, farming: 2, trade: 2, isCapital: false },
    // Cao Cao (Coalition vanguard in Yuzhou)
    xuchang: { owner: 'wei', troops: 10500, defense: 3, farming: 4, trade: 4, isCapital: true },
    // Liu Bei (underdog start on the Yellow River border)
    puyang: { owner: 'shu', troops: 9000, defense: 3, farming: 3, trade: 3, isCapital: true },
    // Kong Rong (Confucian scholar-lord of Beihai)
    beihai: { owner: 'kongrong', troops: 8000, defense: 3, farming: 3, trade: 4, drill: 68, isCapital: true },
    // Tao Qian (Prosperous Xuzhou sanctuary)
    xiapi: { owner: 'taoqian', troops: 9500, defense: 4, farming: 4, trade: 3, isCapital: true },
    // Zhang Lu (Five Pecks of Rice Daoist sanctuary in Hanzhong)
    hanzhong: { owner: 'zhanglu', troops: 8500, defense: 4, farming: 3, trade: 3, drill: 70, isCapital: true },
    // Sun Jian (Changsha & Chaisang)
    changsha: { owner: 'wu', troops: 10000, defense: 3, farming: 3, trade: 3, isCapital: true },
    chaisang: { owner: 'wu', troops: 7000, defense: 3, farming: 3, trade: 3, isCapital: false },
    // Liu Biao (Jingzhou)
    xiangyang: { owner: 'liubiao', troops: 10500, defense: 4, farming: 3, trade: 3, isCapital: true },
    jiangling: { owner: 'liubiao', troops: 8500, defense: 3, farming: 3, trade: 3, isCapital: false },
    jiangxia: { owner: 'liubiao', troops: 7000, defense: 3, farming: 3, trade: 3, isCapital: false },
    wuling: { owner: 'liubiao', troops: 5500, defense: 2, farming: 2, trade: 2, isCapital: false },
    // Yuan Shu (Nanyang & Huainan)
    wan: { owner: 'yuanshu', troops: 9500, defense: 3, farming: 3, trade: 3, isCapital: true },
    hefei: { owner: 'yuanshu', troops: 8000, defense: 3, farming: 2, trade: 3, isCapital: false },
    lujiang: { owner: 'yuanshu', troops: 6500, defense: 3, farming: 2, trade: 3, isCapital: false },
    // Ma Teng (Liangzhou)
    tianshui: { owner: 'mateng', troops: 9500, defense: 3, farming: 2, trade: 2, drill: 76, isCapital: true },
    wuwei: { owner: 'mateng', troops: 7500, defense: 2, farming: 2, trade: 2, drill: 74, isCapital: false },
    // Liu Yan / Liu Zhang (Yizhou)
    chengdu: { owner: 'liuzhang', troops: 11000, defense: 4, farming: 4, trade: 4, isCapital: true },
    jiange: { owner: 'liuzhang', troops: 6500, defense: 5, farming: 1, trade: 1, isCapital: false },
    jiangzhou: { owner: 'liuzhang', troops: 7000, defense: 3, farming: 3, trade: 3, isCapital: false },
    yongan: { owner: 'liuzhang', troops: 5500, defense: 3, farming: 2, trade: 2, isCapital: false },
    // Neutral frontier commanderies
    jianye: { owner: 'neutral', troops: 6500, defense: 3, isCapital: false },
    wu: { owner: 'neutral', troops: 5500, defense: 2, isCapital: false },
    kuaiji: { owner: 'neutral', troops: 5000, defense: 2, isCapital: false },
    jianan: { owner: 'neutral', troops: 4500, defense: 2, isCapital: false },
    shangyong: { owner: 'neutral', troops: 4500, defense: 2, isCapital: false },
    jianning: { owner: 'neutral', troops: 5500, defense: 2, isCapital: false },
  },
  heroPlacements: {
    // Dong Zhuo
    dongzhuo: { faction: 'dong', cityId: 'luoyang', status: 'active', level: 3, loyalty: 100 },
    lubu: { faction: 'dong', cityId: 'luoyang', status: 'active', level: 4, loyalty: 74 },
    liru: { faction: 'dong', cityId: 'luoyang', status: 'active', level: 3, loyalty: 98 },
    diaochan: { faction: 'dong', cityId: 'luoyang', status: 'active', level: 2, loyalty: 65 },
    huaxiong: { faction: 'dong', cityId: 'tongguan', status: 'active', level: 3, loyalty: 94 },
    jiaxu: { faction: 'dong', cityId: 'changan', status: 'active', level: 3, loyalty: 86 },
    // Yuan Shao
    yuanshao: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 100 },
    yanliang: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 95 },
    wenchou: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 95 },
    tianfeng: { faction: 'yuan', cityId: 'ye', status: 'active', level: 3, loyalty: 92 },
    zhanghe: { faction: 'yuan', cityId: 'jinyang', status: 'active', level: 2, loyalty: 88 },
    // Cao Cao
    caocao: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 100 },
    xiahoudun: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 3, loyalty: 98 },
    caoren: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 2, loyalty: 98 },
    xiahouyuan: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 2, loyalty: 98 },
    caohong: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 2, loyalty: 96 },
    yuejin: { faction: 'wei', cityId: 'xuchang', status: 'active', level: 2, loyalty: 92 },
    // Liu Bei
    liubei: { faction: 'shu', cityId: 'puyang', status: 'active', level: 3, loyalty: 100 },
    guanyu: { faction: 'shu', cityId: 'puyang', status: 'active', level: 3, loyalty: 100 },
    zhangfei: { faction: 'shu', cityId: 'puyang', status: 'active', level: 3, loyalty: 100 },
    // Kong Rong (Beihai)
    kongrong: { faction: 'kongrong', cityId: 'beihai', status: 'active', level: 2, loyalty: 100 },
    taishici: { faction: 'kongrong', cityId: 'beihai', status: 'active', level: 3, loyalty: 92 },
    // Tao Qian (Xuzhou)
    taoqian: { faction: 'taoqian', cityId: 'xiapi', status: 'active', level: 2, loyalty: 100 },
    mizhu: { faction: 'taoqian', cityId: 'xiapi', status: 'active', level: 2, loyalty: 96 },
    zangba: { faction: 'taoqian', cityId: 'xiapi', status: 'active', level: 2, loyalty: 86 },
    // Zhang Lu (Hanzhong)
    zhanglu: { faction: 'zhanglu', cityId: 'hanzhong', status: 'active', level: 2, loyalty: 100 },
    yanpu: { faction: 'zhanglu', cityId: 'hanzhong', status: 'active', level: 2, loyalty: 96 },
    // Sun Jian
    sunjian: { faction: 'wu', cityId: 'changsha', status: 'active', level: 3, loyalty: 100 },
    sunce: { faction: 'wu', cityId: 'changsha', status: 'active', level: 2, loyalty: 100 },
    huanggai: { faction: 'wu', cityId: 'changsha', status: 'active', level: 3, loyalty: 96 },
    chengpu: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 3, loyalty: 96 },
    // Liu Biao
    liubiao: { faction: 'liubiao', cityId: 'xiangyang', status: 'active', level: 2, loyalty: 100 },
    kuailiang: { faction: 'liubiao', cityId: 'xiangyang', status: 'active', level: 2, loyalty: 94 },
    wenpin: { faction: 'liubiao', cityId: 'jiangling', status: 'active', level: 2, loyalty: 94 },
    huangzhong: { faction: 'liubiao', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 88 },
    // Yuan Shu
    yuanshu: { faction: 'yuanshu', cityId: 'wan', status: 'active', level: 2, loyalty: 100 },
    jiling: { faction: 'yuanshu', cityId: 'hefei', status: 'active', level: 2, loyalty: 95 },
    // Ma Teng
    mateng: { faction: 'mateng', cityId: 'tianshui', status: 'active', level: 3, loyalty: 100 },
    machao: { faction: 'mateng', cityId: 'tianshui', status: 'active', level: 2, loyalty: 100 },
    hansui: { faction: 'mateng', cityId: 'wuwei', status: 'active', level: 2, loyalty: 82 },
    pangde: { faction: 'mateng', cityId: 'wuwei', status: 'active', level: 2, loyalty: 95 },
    // Liu Yan / Liu Zhang
    liuzhang: { faction: 'liuzhang', cityId: 'chengdu', status: 'active', level: 2, loyalty: 100 },
    yanyan: { faction: 'liuzhang', cityId: 'jiangzhou', status: 'active', level: 2, loyalty: 94 },
    liyan: { faction: 'liuzhang', cityId: 'yongan', status: 'active', level: 2, loyalty: 88 },
    huojun: { faction: 'liuzhang', cityId: 'jiange', status: 'active', level: 2, loyalty: 90 },
    // Local neutral defenders
    yanbaihu: { faction: 'neutral', cityId: 'wu', status: 'active', level: 1, loyalty: 80 },
    menghuo: { faction: 'neutral', cityId: 'jianning', status: 'active', level: 2, loyalty: 85 },
    // Famous wandering legends across China (ready to recruit!)
    zhaoyun: { faction: 'neutral', cityId: 'ye', status: 'wandering', level: 2, loyalty: 75 },
    guojia: { faction: 'neutral', cityId: 'xuchang', status: 'wandering', level: 2, loyalty: 75 },
    dianwei: { faction: 'neutral', cityId: 'puyang', status: 'wandering', level: 2, loyalty: 75 },
    xuchu: { faction: 'neutral', cityId: 'xuchang', status: 'wandering', level: 2, loyalty: 75 },
    zhouyu: { faction: 'neutral', cityId: 'lujiang', status: 'wandering', level: 2, loyalty: 75 },
    zhoutai: { faction: 'neutral', cityId: 'jianye', status: 'wandering', level: 2, loyalty: 75 },
    ganning: { faction: 'neutral', cityId: 'jiangling', status: 'wandering', level: 2, loyalty: 75 },
    weiyan: { faction: 'neutral', cityId: 'changsha', status: 'wandering', level: 2, loyalty: 75 },
    zhugeliang: { faction: 'neutral', cityId: 'xiangyang', status: 'wandering', level: 2, loyalty: 75 },
    pangtong: { faction: 'neutral', cityId: 'xiangyang', status: 'wandering', level: 2, loyalty: 75 },
    fazheng: { faction: 'neutral', cityId: 'chengdu', status: 'wandering', level: 2, loyalty: 75 },
    zhangliao: { faction: 'neutral', cityId: 'jinyang', status: 'wandering', level: 2, loyalty: 75 },
    xuhuang: { faction: 'neutral', cityId: 'luoyang', status: 'wandering', level: 2, loyalty: 75 },
    yujin: { faction: 'neutral', cityId: 'puyang', status: 'wandering', level: 2, loyalty: 75 },
    chengong: { faction: 'neutral', cityId: 'puyang', status: 'wandering', level: 2, loyalty: 75 },
    gaoshun: { faction: 'neutral', cityId: 'jinyang', status: 'wandering', level: 2, loyalty: 75 },
    simayi: { faction: 'neutral', cityId: 'luoyang', status: 'wandering', level: 1, loyalty: 75 },
    huatuo: { faction: 'neutral', cityId: 'hefei', status: 'wandering', level: 2, loyalty: 75 },
    xiaoqiao: { faction: 'neutral', cityId: 'lujiang', status: 'wandering', level: 1, loyalty: 75 },
    zhenji: { faction: 'neutral', cityId: 'ye', status: 'wandering', level: 1, loyalty: 75 },
  },
  diplomacyOverrides: buildCoalition190Diplomacy(),
  victory: {
    maxTurns: null,
    cityCountTarget: VICTORY_CITY_TARGET,
    objectiveCityIds: [],
    summary: {
      en: `Hold ${VICTORY_CITY_TARGET} of 32 cities or outlast all 11 rival zhuhous to unify China.`,
      zh: `据有 32 城中之 ${VICTORY_CITY_TARGET} 城，或平定其余十一路诸侯即可一统天下。`,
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
    en: `190 AD (Chuping Year 1) — You arrive at the dawn of the Warlord Era! Pledging your 2026 foresight to ${faction.rulerName.en} of ${faction.name.en}, you enter the 12-zhuhou Coalition Against Dong Zhuo. Claim ${VICTORY_CITY_TARGET} commanderies to forge a new dynasty!`,
    zh: `初平元年（190年）春——你穿越至群雄初起之世！携二十一世纪先知与格物奇技投效${faction.name.zh}${faction.rulerName.zh}，纵横讨董十二路诸侯乱局。夺取 ${VICTORY_CITY_TARGET} 座城池即可再造华夏！`,
  }),
  pickStoryEvent: pickCoalition190StoryEvent,
  resolveStoryEvent: resolveCoalition190StoryEvent,
};
