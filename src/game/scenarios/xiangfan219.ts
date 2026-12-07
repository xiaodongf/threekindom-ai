import type { GameState, LocalizedText, StoryEvent } from '../types.js';
import type { ScenarioDefinition, ScenarioStoryResolution } from './types.js';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickXiangfanStoryEvent(state: GameState): StoryEvent | null {
  if (state.activeEvent) return null;
  const { turn, playerFaction, chrono } = state;

  // Turn 2 (Aug 219 AD): Autumn Rains & Flooding the Seven Armies
  if (turn === 2 && !chrono.triggeredEventIds.includes('xf_han_flood')) {
    if (playerFaction === 'shu') {
      return {
        id: 'xf_han_flood',
        kind: 'fated_crisis',
        heroId: 'guanyu',
        title: {
          en: 'Autumn Deluge: Flooding the Seven Armies (水淹七军)',
          zh: '汉水暴涨：水淹七军',
        },
        subtitle: {
          en: 'Aug 219 AD · Xiangfan Turning Point',
          zh: '建安二十四年八月 · 襄樊关键节点',
        },
        body: {
          en: 'Ten days of torrential rain swell the Han River. Your historical records confirm Yu Jin has camped his seven relief armies in the low valley north of Xiangyang — one decisive dike breach will drown Wei’s vanguard!',
          zh: '连日秋雨令汉水暴涨。史书记载于禁七军正屯于樊北低洼处，趁势决堤放水，可一举摧毁曹魏援军前锋！',
        },
        choices: [
          {
            id: 'xf_shu_unleash_flood',
            label: { en: 'Breach the Dikes & Strike by Boat', zh: '决堤放水，乘船掩杀' },
            desc: {
              en: 'Wei loses 2,800 troops at Wan (or Xiangyang); Jiangling gains +10 Drill, Trust +10, Divergence +8%.',
              zh: '重创曹魏宛城/襄阳守军 2,800 人，江陵练度 +10，主公信任 +10，偏移 +8%。',
            },
          },
          {
            id: 'xf_shu_conserve_dikes',
            label: { en: 'Preserve Farmlands & Stockpile Grain', zh: '保全堤坝，稳固军粮' },
            desc: {
              en: 'Avoid flooding civilians: +260 Gold, +300 Food, Suspicion -6, Support +8 in Shu cities.',
              zh: '免淹百姓以安民心：金 +260、粮 +300，朝堂猜忌 -6，蜀军各城民心 +8。',
            },
          },
        ],
      };
    }

    if (playerFaction === 'wei') {
      return {
        id: 'xf_han_flood',
        kind: 'fated_crisis',
        heroId: 'yujin',
        title: {
          en: 'Chrono-Warning: Han River Flash Flood (汉水天险)',
          zh: '先知警报：汉水决堤之危',
        },
        subtitle: {
          en: 'Aug 219 AD · Rewrite the Fate of the Seven Armies',
          zh: '建安二十四年八月 · 改写七军覆没之劫',
        },
        body: {
          en: 'Heavy autumn rains darken the skies over Xiangyang. You know from history that Guan Yu is poised to flood Yu Jin’s lowland camp and wipe out Wei’s entire relief force within days!',
          zh: '秋雨连绵，汉水猛涨。你深知史书中关羽即将借暴雨淹没于禁七军、生擒于禁！此刻尚来得及改命。',
        },
        choices: [
          {
            id: 'xf_wei_relocate_high',
            label: { en: 'Order Yu Jin to High Ground Immediately', zh: '急令于禁移营高阜避水' },
            desc: {
              en: 'Avert the flood disaster: +2,200 troops preserved at Wan, Trust +10, Divergence +14%.',
              zh: '力挽七军免遭水厄：宛城增兵 2,200，主公信任 +10，历史偏移 +14%。',
            },
          },
          {
            id: 'xf_wei_fortify_xiangyang',
            label: { en: 'Reinforce Xiangyang Ramparts Instead', zh: '固守襄阳城垣以待援军' },
            desc: {
              en: 'Mend Xiangyang walls & +1,200 garrison there, Suspicion -6 (Wan still suffers -1,500 flood losses).',
              zh: '修复襄阳城防并增兵 1,200，朝堂猜忌 -6（宛城仍受水患损兵 1,500）。',
            },
          },
        ],
      };
    }

    // Wu perspective
    return {
      id: 'xf_han_flood',
      kind: 'what_if',
      heroId: 'lumeng',
      title: {
        en: 'Han River Deluge: Wei & Shu Locked in Struggle',
        zh: '汉水大涨：魏蜀死战襄樊',
      },
      subtitle: {
        en: 'Aug 219 AD · Jiangdong Strategic Window',
        zh: '建安二十四年八月 · 江东坐山观虎斗',
      },
      body: {
        en: 'Autumn floods erupt along the Han River while Guan Yu throws every elite regiment against Xiangyang. Lu Meng whispers that Jiangling’s Yangtze watchtowers are thinly manned.',
        zh: '汉水秋汛骤起，关羽悉起荆州精锐北攻襄阳。吕蒙密奏：江陵沿江烽燧守备空虚，正是江东谋局之时！',
      },
      choices: [
        {
          id: 'xf_wu_stage_barges',
          label: { en: 'Quietly Stage River Barges at Jiangxia', zh: '密调战船囤兵江夏' },
          desc: {
            en: '+2,200 troops & +10 Drill at Jiangxia, +200 Food for the coming crossing.',
            zh: '江夏增兵 2,200、练度 +10，军粮 +200，蓄势待发。',
          },
        },
        {
          id: 'xf_wu_secret_envoy',
          label: { en: 'Dispatch Secret Envoys to Cao Cao', zh: '遣密使通好曹魏共谋荆州' },
          desc: {
            en: 'Wei–Wu relation +35, +280 Gold in northern subsidies, Divergence +6%.',
            zh: '魏吴关系 +35，获曹魏军资 280 金，历史偏移 +6%。',
          },
        },
      ],
    };
  }

  // Turn 4 (Oct 219 AD): White-Robed Crossing
  if (turn === 4 && !chrono.triggeredEventIds.includes('xf_white_robe')) {
    if (playerFaction === 'wu') {
      return {
        id: 'xf_white_robe',
        kind: 'fated_crisis',
        heroId: 'lumeng',
        title: {
          en: 'Operation White-Robed Crossing (白衣渡江)',
          zh: '奇谋发动：白衣渡江',
        },
        subtitle: {
          en: 'Oct 219 AD · Lu Meng’s Disguised River Fleet',
          zh: '建安二十四年十月 · 吕蒙精锐伪装商船',
        },
        body: {
          en: 'Lu Meng feigns grave illness while young Lu Xun flatters Guan Yu into shifting even more garrisons north. Your elite marines stand ready in white merchant robes to slip past the Yangtze signal towers!',
          zh: '吕蒙托病还建业，陆逊致书骄敌，关羽果抽调后防北上！东吴精锐尽穿白衣摇橹，随时可突袭江陵烽火台！',
        },
        choices: [
          {
            id: 'xf_wu_white_robe_strike',
            label: { en: 'Execute the White-Robed Infiltration', zh: '白衣渡江，奇袭荆州后防' },
            desc: {
              en: 'End Shu–Wu truce; Shu’s Jiangling loses 2,200 troops & 1 wall level; Wu gains +10 Trust.',
              zh: '破蜀吴停战，江陵蜀军惊溃损兵 2,200 且城防 -1；东吴主公信任 +10。',
            },
          },
          {
            id: 'xf_wu_open_fleet',
            label: { en: 'Sound Drums for an Open River Campaign', zh: '鸣鼓正师，堂堂正正争荆州' },
            desc: {
              en: 'Keep martial honor: +10 Loyalty to all Wu heroes, +2,400 troops at Jiangxia/Chaisang.',
              zh: '不袭盟友暗箭：全军武将忠诚 +10，江夏/柴桑增兵 2,400。',
            },
          },
        ],
      };
    }

    if (playerFaction === 'shu') {
      return {
        id: 'xf_white_robe',
        kind: 'fated_crisis',
        heroId: 'guanyu',
        title: {
          en: 'Prophecy Warning: White-Robed Merchant Boats!',
          zh: '穿越警报：江面惊现白衣商船！',
        },
        subtitle: {
          en: 'Oct 219 AD · Save Jiangling from Betrayal',
          zh: '建安二十四年十月 · 识破吕蒙白衣渡江',
        },
        body: {
          en: 'Word arrives that Lu Meng has retired ill and an unknown scholar named Lu Xun replaced him. Your 21st-century history memory flashes red: it is a trap! White-robed Wu marines are about to seize Jiangling from behind!',
          zh: '探报吕蒙病退、儒生陆逊代守陆口。你猛然警醒：这正是史书「白衣渡江」的致命杀局，江陵危在旦夕！',
        },
        choices: [
          {
            id: 'xf_shu_guard_watchtowers',
            label: { en: 'Alert Watchtowers & Fortify Jiangling (-180 Gold)', zh: '严戒沿江烽燧，重兵固守江陵（耗 180 金）' },
            desc: {
              en: 'Foil the ambush: Jiangling gains +2,500 troops & +1 Defense (max 5), Divergence +14%, Trust +10.',
              zh: '识破诡计！江陵增兵 2,500 且城防 +1（至多 5 级），历史偏移 +14%，信任 +10。',
            },
            goldCost: 180,
          },
          {
            id: 'xf_shu_press_xiangyang',
            label: { en: 'Gamble Everything on Taking Xiangyang First', zh: '豪赌北进，全力强攻襄阳' },
            desc: {
              en: '+2,400 troops & +12 Drill at your northernmost army, but Wu hostility surges & truce breaks.',
              zh: '前线大军增兵 2,400、练度 +12，但蜀吴停战破裂、江东即刻发难！',
            },
          },
        ],
      };
    }

    // Wei perspective
    return {
      id: 'xf_white_robe',
      kind: 'what_if',
      heroId: 'simayi',
      title: {
        en: 'Sima Yi’s Counsel: Turn Sun Quan Against Guan Yu',
        zh: '司马懿献策：联吴袭关羽之后',
      },
      subtitle: {
        en: 'Oct 219 AD · Grand Diplomacy Over Jingzhou',
        zh: '建安二十四年十月 · 驱虎吞狼之计',
      },
      body: {
        en: 'Sima Yi advises promising Sun Quan recognition over Southern Jingzhou so Wu stabs Guan Yu in the back at Jiangling, forcing Shu to lift the siege of Xiangyang.',
        zh: '司马懿建言：遣使许诺孙权江南封地，诱使东吴偷袭江陵，则襄樊之围不战自解！',
      },
      choices: [
        {
          id: 'xf_wei_enfeoff_wu',
          label: { en: 'Promise Southern Jingzhou to Sun Quan', zh: '遣使封赏孙权，促吴背刺蜀汉' },
          desc: {
            en: 'Wei–Wu relation +40; Shu–Wu truce ends & drops to War; Wei Trust +8.',
            zh: '魏吴关系 +40，蜀吴停战即刻破裂交战，主公信任 +8。',
          },
        },
        {
          id: 'xf_wei_rally_north',
          label: { en: 'Keep Jingzhou Claim & Mobilize Northern Reserves', zh: '不割寸土，自调中原劲旅破敌' },
          desc: {
            en: '+2,600 troops at Wan (or Xiangyang) & +8 Loyalty across Wei heroes.',
            zh: '宛城/襄阳增兵 2,600，曹魏众将忠诚 +8。',
          },
        },
      ],
    };
  }

  // Turn 6 (Dec 219 AD): Meng Da's Hesitation at Shangyong
  if (turn === 6 && !chrono.triggeredEventIds.includes('xf_mengda_shangyong')) {
    if (playerFaction === 'shu') {
      return {
        id: 'xf_mengda_shangyong',
        kind: 'fated_crisis',
        heroId: 'mengda',
        title: {
          en: 'Crisis at Shangyong: Meng Da’s Wavering Banner',
          zh: '上庸危局：孟达观望不前',
        },
        subtitle: {
          en: 'Dec 219 AD · The Eastern Commanderies Dilemma',
          zh: '建安二十四年十二月 · 东三郡向背',
        },
        body: {
          en: 'In history, Meng Da refused to march out from Shangyong to aid Guan Yu and later defected to Wei. His dispatches have grown cold and evasive.',
          zh: '史实中孟达坐视关羽败亡而拒不发兵，旋即降魏。此刻上庸军报敷衍塞责，恐生异心！',
        },
        choices: [
          {
            id: 'xf_shu_bind_mengda',
            label: { en: 'Send Imperial Seal & Gold to Secure Shangyong (-160 Gold)', zh: '驰赐金印厚赏安抚孟达（耗 160 金）' },
            desc: {
              en: 'Meng Da Loyalty +25, +2,000 troops at Shangyong (if Shu-held), Divergence +8%.',
              zh: '孟达忠诚 +25，若上庸仍在蜀手则增兵 2,000，历史偏移 +8%。',
            },
            goldCost: 160,
          },
          {
            id: 'xf_shu_divert_supply',
            label: { en: 'Strip Supply Wagons for the Main Front', zh: '抽调上庸粮秣直援主力' },
            desc: {
              en: '+300 Food & +200 Gold immediately, but Meng Da Loyalty -25.',
              zh: '立得军粮 +300、军饷 +200，但孟达忠诚 -25。',
            },
          },
        ],
      };
    }

    if (playerFaction === 'wei') {
      return {
        id: 'xf_mengda_shangyong',
        kind: 'what_if',
        heroId: 'mengda',
        title: {
          en: 'Secret Correspondence from Shangyong',
          zh: '上庸密信：离间孟达',
        },
        subtitle: {
          en: 'Dec 219 AD · Exploit Cracks in Shu’s Flank',
          zh: '建安二十四年十二月 · 瓦解蜀军侧翼',
        },
        body: {
          en: 'Northern spies report that Meng Da at Shangyong resents Guan Yu’s stern reprimands. A timely bribe could shatter Shu’s western flank!',
          zh: '细作密报：上庸孟达素怨关羽严苛，若遣使重金招降，必乱蜀军西翼！',
        },
        choices: [
          {
            id: 'xf_wei_bribe_mengda',
            label: { en: 'Dispatch Secret Gold & Generalship Patent (-150 Gold)', zh: '密赐金帛封侯招抚孟达（耗 150 金）' },
            desc: {
              en: 'If Shu holds Shangyong: garrison drops by 2,000 & Meng Da Loyalty -30 (Trust +6).',
              zh: '若上庸属蜀：守军哗变减员 2,000 且孟达忠诚 -30，主公信任 +6。',
            },
            goldCost: 150,
          },
          {
            id: 'xf_wei_save_treasury',
            label: { en: 'Focus Treasury on Frontline Pay', zh: '留金犒赏前线将士' },
            desc: {
              en: '+250 Gold & +8 Drill in Xiangyang/Wan.',
              zh: '获军资 +250 金，襄阳/宛城练度 +8。',
            },
          },
        ],
      };
    }

    return {
      id: 'xf_mengda_shangyong',
      kind: 'hero_vignette',
      heroId: 'luxun',
      title: {
        en: 'Lu Xun’s Pacification of Jingnan',
        zh: '陆逊安抚荆南郡县',
      },
      subtitle: {
        en: 'Dec 219 AD · Securing the Southern Riverbank',
        zh: '建安二十四年十二月 · 稳固江南后方',
      },
      body: {
        en: 'Lu Xun proposes opening captured granaries to win over Jingzhou gentry and pressing local river pilots into Eastern Wu service.',
        zh: '陆逊建言：开仓赈抚荆襄士民，招募熟谙水道之舟师，则江东霸业可定。',
      },
      choices: [
        {
          id: 'xf_wu_pacify_jingnan',
          label: { en: 'Open Granaries & Enlist River Pilots', zh: '开仓抚民，募江陵舟师' },
          desc: {
            en: '+2,000 troops at Chaisang/Jiangxia & +10 Support across Wu cities.',
            zh: '柴桑/江夏增兵 2,000，东吴各城民心 +10。',
          },
        },
        {
          id: 'xf_wu_tax_merchants',
          label: { en: 'Levy Yangtze Merchant Tariffs', zh: '加征江关商税充实军资' },
          desc: {
            en: '+320 Gold & +260 Food immediately.',
            zh: '立得军饷 +320 金、军粮 +260。',
          },
        },
      ],
    };
  }

  return null;
}

function resolveXiangfanStoryEvent(
  state: GameState,
  choiceId: string
): ScenarioStoryResolution | null {
  const player = state.playerFaction;
  const factions = { ...state.factions };
  const cities = { ...state.cities };
  const generals = { ...state.generals };
  const diplomacy = { ...state.diplomacy };
  const chrono = { ...state.chrono };

  const adjustCity = (id: string, fn: (c: (typeof cities)[string]) => (typeof cities)[string]) => {
    if (cities[id]) cities[id] = fn(cities[id]);
  };
  const firstOwned = (fid: 'wei' | 'shu' | 'wu', preferred: string[]): string | undefined =>
    preferred.find((id) => cities[id]?.owner === fid) ??
    Object.values(cities).find((c) => c.owner === fid)?.id;

  let logText: LocalizedText | null = null;

  switch (choiceId) {
    case 'xf_shu_unleash_flood': {
      const targetId = firstOwned('wei', ['wan', 'xiangyang']);
      if (targetId) {
        adjustCity(targetId, (c) => ({ ...c, troops: Math.max(1500, c.troops - 2800) }));
      }
      const jiang = firstOwned('shu', ['jiangling', 'yongan']);
      if (jiang) adjustCity(jiang, (c) => ({ ...c, drill: clamp(c.drill + 10, 0, 100) }));
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 8, 0, 100);
      logText = {
        en: 'Han River dikes burst! Wei’s northern camp lost 2,800 men to the roaring floodwaters!',
        zh: '汉水决堤，滔天浊浪直卷魏营！曹魏损兵 2,800，蜀军士气大振！',
      };
      break;
    }
    case 'xf_shu_conserve_dikes': {
      factions.shu = { ...factions.shu, gold: factions.shu.gold + 260, food: factions.shu.food + 300 };
      chrono.suspicion = clamp(chrono.suspicion - 6, 0, 100);
      for (const c of Object.values(cities)) {
        if (c.owner === 'shu') cities[c.id] = { ...c, support: clamp(c.support + 8, 0, 100) };
      }
      logText = {
        en: 'Spared the farmlands along the Han River (+260 Gold, +300 Food, +8 Support across Shu cities).',
        zh: '保全汉水良田百姓，军粮充盈（金 +260、粮 +300，蜀城民心 +8）。',
      };
      break;
    }
    case 'xf_wei_relocate_high': {
      const wanId = firstOwned('wei', ['wan', 'xiangyang']);
      if (wanId) adjustCity(wanId, (c) => ({ ...c, troops: c.troops + 2200, drill: clamp(c.drill + 8, 0, 100) }));
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      chrono.divergence = clamp(chrono.divergence + 14, 0, 100);
      logText = {
        en: 'Timeline rewritten! Yu Jin moved to high ground before the deluge — 2,200 elite soldiers saved!',
        zh: '逆天改命！于禁依令急迁高阜避过洪峰，七军主力保全并增兵 2,200！',
      };
      break;
    }
    case 'xf_wei_fortify_xiangyang': {
      if (cities.xiangyang?.owner === 'wei') {
        adjustCity('xiangyang', (c) => ({ ...c, troops: c.troops + 1200, wallScar: undefined }));
      }
      if (cities.wan?.owner === 'wei') {
        adjustCity('wan', (c) => ({ ...c, troops: Math.max(1500, c.troops - 1500) }));
      }
      chrono.suspicion = clamp(chrono.suspicion - 6, 0, 100);
      logText = {
        en: 'Reinforced Xiangyang walls (+1,200 troops), though autumn floods still cost Wan 1,500 men.',
        zh: '急固襄阳城垣增兵 1,200，然宛城外营仍遭秋汛损兵 1,500。',
      };
      break;
    }
    case 'xf_wu_stage_barges': {
      const portId = firstOwned('wu', ['jiangxia', 'chaisang']);
      if (portId) adjustCity(portId, (c) => ({ ...c, troops: c.troops + 2200, drill: clamp(c.drill + 10, 0, 100) }));
      factions.wu = { ...factions.wu, food: factions.wu.food + 200 };
      logText = {
        en: 'Eastern Wu quietly staged river barges along the Yangtze (+2,200 troops, +200 Food).',
        zh: '东吴暗调江夏艨艟战船，水师增兵 2,200、粮草 +200。',
      };
      break;
    }
    case 'xf_wu_secret_envoy': {
      if (diplomacy['wei-wu']) {
        const nextScore = clamp(diplomacy['wei-wu'].score + 35, -100, 100);
        diplomacy['wei-wu'] = { ...diplomacy['wei-wu'], score: nextScore, status: nextScore >= 40 ? 'allied' : 'neutral' };
      }
      factions.wu = { ...factions.wu, gold: factions.wu.gold + 280 };
      chrono.divergence = clamp(chrono.divergence + 6, 0, 100);
      logText = {
        en: 'Secret envoys reached Cao Cao’s court (+35 Wei–Wu relation, +280 Gold).',
        zh: '东吴密使北上许都，魏吴关系大增（+35），获军饷 280 金。',
      };
      break;
    }
    case 'xf_wu_white_robe_strike': {
      if (diplomacy['shu-wu']) {
        diplomacy['shu-wu'] = { ...diplomacy['shu-wu'], score: -75, truceTurnsLeft: 0, status: 'war' };
      }
      if (cities.jiangling && cities.jiangling.owner === 'shu') {
        adjustCity('jiangling', (c) => ({
          ...c,
          troops: Math.max(2000, c.troops - 2200),
          defense: Math.max(1, c.defense - 1),
          wallScar: 2,
        }));
      }
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'White-Robed Crossing! Disguised Wu marines neutralized the Yangtze beacons — Jiangling’s defenses cracked (-2,200 Shu troops, -1 Wall)!',
        zh: '白衣渡江奇袭得手！沿江烽燧尽失，江陵守军惊乱减员 2,200、城防 -1！',
      };
      break;
    }
    case 'xf_wu_open_fleet': {
      const portId = firstOwned('wu', ['jiangxia', 'chaisang']);
      if (portId) adjustCity(portId, (c) => ({ ...c, troops: c.troops + 2400 }));
      for (const g of Object.values(generals)) {
        if (g.faction === 'wu' && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 10, 0, 100) };
        }
      }
      logText = {
        en: 'Eastern Wu sounded war drums openly (+2,400 marines, +10 Loyalty across Wu heroes).',
        zh: '江东鸣鼓誓师堂堂北进，增兵 2,400，东吴众将忠诚 +10！',
      };
      break;
    }
    case 'xf_shu_guard_watchtowers': {
      const cost = Math.min(factions.shu.gold, 180);
      factions.shu = { ...factions.shu, gold: factions.shu.gold - cost };
      const jId = firstOwned('shu', ['jiangling', 'wuling']);
      if (jId) {
        adjustCity(jId, (c) => ({
          ...c,
          troops: c.troops + 2500,
          defense: Math.min(5, c.defense + 1),
        }));
      }
      chrono.divergence = clamp(chrono.divergence + 14, 0, 100);
      chrono.trust = clamp(chrono.trust + 10, 0, 100);
      logText = {
        en: 'Your foresight exposed Lu Meng’s ruse! Watchtowers doubled and Jiangling fortified (+2,500 troops, +1 Defense)!',
        zh: '先知神算识破白衣渡江！沿江烽燧严密戒备，江陵增兵 2,500、城防 +1！',
      };
      break;
    }
    case 'xf_shu_press_xiangyang': {
      const frontId = firstOwned('shu', ['jiangling', 'shangyong', 'yongan']);
      if (frontId) adjustCity(frontId, (c) => ({ ...c, troops: c.troops + 2400, drill: clamp(c.drill + 12, 0, 100) }));
      if (diplomacy['shu-wu']) {
        diplomacy['shu-wu'] = { ...diplomacy['shu-wu'], score: -70, truceTurnsLeft: 0, status: 'war' };
      }
      logText = {
        en: 'Gambled on the northern offensive (+2,400 troops, +12 Drill), but Sun Quan tore up the Jingzhou truce!',
        zh: '孤注一掷猛攻襄樊（前线增兵 2,400、练度 +12），东吴趁势撕毁停战！',
      };
      break;
    }
    case 'xf_wei_enfeoff_wu': {
      if (diplomacy['wei-wu']) {
        const s = clamp(diplomacy['wei-wu'].score + 40, -100, 100);
        diplomacy['wei-wu'] = { ...diplomacy['wei-wu'], score: s, truceTurnsLeft: 4, status: 'allied' };
      }
      if (diplomacy['shu-wu']) {
        diplomacy['shu-wu'] = { ...diplomacy['shu-wu'], score: -80, truceTurnsLeft: 0, status: 'war' };
      }
      chrono.trust = clamp(chrono.trust + 8, 0, 100);
      logText = {
        en: 'Sima Yi’s envoy sealed the pact with Sun Quan — Wei & Wu ally while Shu–Wu erupts into war!',
        zh: '司马懿驱虎吞狼计成！魏吴结盟，东吴即刻向蜀汉宣战！',
      };
      break;
    }
    case 'xf_wei_rally_north': {
      const baseId = firstOwned('wei', ['wan', 'xiangyang']);
      if (baseId) adjustCity(baseId, (c) => ({ ...c, troops: c.troops + 2600 }));
      for (const g of Object.values(generals)) {
        if (g.faction === 'wei' && g.status === 'active') {
          generals[g.id] = { ...g, loyalty: clamp(g.loyalty + 8, 0, 100) };
        }
      }
      logText = {
        en: 'Mobilized northern elite reserves independently (+2,600 troops, +8 Hero Loyalty).',
        zh: '不借外力自调中原劲旅，增兵 2,600，曹魏众将忠诚 +8！',
      };
      break;
    }
    case 'xf_shu_bind_mengda': {
      const cost = Math.min(factions.shu.gold, 160);
      factions.shu = { ...factions.shu, gold: factions.shu.gold - cost };
      if (generals.mengda) generals.mengda = { ...generals.mengda, loyalty: clamp(generals.mengda.loyalty + 25, 0, 100) };
      if (cities.shangyong?.owner === 'shu') {
        adjustCity('shangyong', (c) => ({ ...c, troops: c.troops + 2000 }));
      }
      chrono.divergence = clamp(chrono.divergence + 8, 0, 100);
      logText = {
        en: 'Imperial seal and gold secured Meng Da’s loyalty at Shangyong (+25 Loyalty, +2,000 troops)!',
        zh: '金印厚赏稳住上庸！孟达感念皇恩（忠诚 +25），上庸增兵 2,000！',
      };
      break;
    }
    case 'xf_shu_divert_supply': {
      factions.shu = { ...factions.shu, gold: factions.shu.gold + 200, food: factions.shu.food + 300 };
      if (generals.mengda) generals.mengda = { ...generals.mengda, loyalty: clamp(generals.mengda.loyalty - 25, 0, 100) };
      logText = {
        en: 'Diverted Shangyong supplies (+200 Gold, +300 Food), deeply alienating Meng Da (-25 Loyalty).',
        zh: '抽调上庸粮饷赴前线（金 +200、粮 +300），孟达愈发离心（忠诚 -25）。',
      };
      break;
    }
    case 'xf_wei_bribe_mengda': {
      const cost = Math.min(factions.wei.gold, 150);
      factions.wei = { ...factions.wei, gold: factions.wei.gold - cost };
      if (generals.mengda) generals.mengda = { ...generals.mengda, loyalty: clamp(generals.mengda.loyalty - 30, 0, 100) };
      if (cities.shangyong?.owner === 'shu') {
        adjustCity('shangyong', (c) => ({ ...c, troops: Math.max(1200, c.troops - 2000) }));
      }
      chrono.trust = clamp(chrono.trust + 6, 0, 100);
      logText = {
        en: 'Secret gold sowed mutiny in Shangyong (-2,000 Shu troops, Meng Da Loyalty -30)!',
        zh: '密使重金策反成功，上庸蜀军人心动摇减员 2,000，孟达忠诚大跌！',
      };
      break;
    }
    case 'xf_wei_save_treasury': {
      factions.wei = { ...factions.wei, gold: factions.wei.gold + 250 };
      for (const id of ['xiangyang', 'wan']) {
        if (cities[id]?.owner === 'wei') adjustCity(id, (c) => ({ ...c, drill: clamp(c.drill + 8, 0, 100) }));
      }
      logText = {
        en: 'Distributed war chest bonuses to Wei garrisons (+250 Gold, +8 Drill).',
        zh: '重金犒赏襄樊将士，军资 +250 金，前线练度 +8。',
      };
      break;
    }
    case 'xf_wu_pacify_jingnan': {
      const baseId = firstOwned('wu', ['jiangxia', 'chaisang']);
      if (baseId) adjustCity(baseId, (c) => ({ ...c, troops: c.troops + 2000 }));
      for (const c of Object.values(cities)) {
        if (c.owner === 'wu') cities[c.id] = { ...c, support: clamp(c.support + 10, 0, 100) };
      }
      logText = {
        en: 'Lu Xun pacified the Yangtze river towns (+2,000 recruits, +10 Support across Wu cities).',
        zh: '陆逊仁政安民，东吴募得舟师 2,000，诸城民心 +10！',
      };
      break;
    }
    case 'xf_wu_tax_merchants': {
      factions.wu = { ...factions.wu, gold: factions.wu.gold + 320, food: factions.wu.food + 260 };
      logText = {
        en: 'Yangtze river customs swelled Jiangdong’s war chest (+320 Gold, +260 Food).',
        zh: '江关商税充盈府库，东吴军饷 +320 金、军粮 +260。',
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
      playerFaction: player,
    },
    logText,
  };
}

export const XIANGFAN_219_SCENARIO: ScenarioDefinition = {
  id: 'xiangfan_219',
  mode: 'theater_campaign',
  title: {
    en: 'Battle of Xiangfan & Jingzhou (219 AD)',
    zh: '襄樊之战 · 荆州风云（219年）',
  },
  shortTitle: {
    en: 'Xiangfan (219)',
    zh: '襄樊之战',
  },
  subtitle: {
    en: '9-city Jingzhou theater · 12 monthly turns · Wei, Shu & Wu clash for the heart of China.',
    zh: '九城荆襄战区 · 十二月决战 · 魏蜀吴三方逐鹿襄阳江陵。',
  },
  eraLabel: {
    en: 'Jul 219 AD · Battle of Xiangfan',
    zh: '建安二十四年七月 · 襄樊决战',
  },
  briefing: {
    en: 'Guan Yu marches north from Jiangling to besiege Cao Ren at Xiangyang, shaking the Central Plains. Yet behind Shu’s lines, Lu Meng’s white-robed marines wait along the Yangtze. Seize 2 of the 3 strongholds (Xiangyang, Jiangling, Jiangxia) for 3 turns or lead in Victory Points after 12 months!',
    zh: '关羽北伐襄樊、威震华夏，曹仁苦守待援，而江东吕蒙陆逊正虎视江陵后防。连据三座要塞（襄阳、江陵、江夏）中之二达三回合，或十二月终局积分居首者胜！',
  },
  historicalOutcome: {
    en: 'Historically, Guan Yu drowned Yu Jin’s Seven Armies in autumn floods, but Xu Huang broke the siege while Lu Meng’s White-Robed Crossing seized Jiangling — ending Shu’s dream of a two-pronged northern offensive.',
    zh: '史实中关羽水淹七军威震中原，然徐晃驰援解樊城之围、吕蒙白衣渡江袭取江陵，蜀汉尽失荆州，隆中对大计自此折戟。',
  },
  estimatedMinutes: [60, 100],
  recommendedPlayers: {
    en: '1 Player vs. 2 AI · ~60–90 min',
    zh: '单人三方决战 · 约 60–90 分钟',
  },
  startYear: 219,
  startMonth: 7,
  startSeason: 'summer',
  turnUnit: 'month',
  playableFactions: ['wei', 'shu', 'wu'],
  activeCityIds: [
    'wan',
    'xiangyang',
    'shangyong',
    'yongan',
    'jiangling',
    'wuling',
    'jiangxia',
    'changsha',
    'chaisang',
  ],
  coverRulerIds: {
    wei: 'caoren',
    shu: 'guanyu',
    wu: 'lumeng',
  },
  cityOverrides: {
    wan: { owner: 'wei', troops: 10500, defense: 3, farming: 3, trade: 3, drill: 62, support: 68 },
    xiangyang: { owner: 'wei', troops: 11500, defense: 4, farming: 3, trade: 3, drill: 70, support: 70, isCapital: true },
    shangyong: { owner: 'shu', troops: 6000, defense: 3, farming: 2, trade: 2, drill: 56, support: 60 },
    yongan: { owner: 'shu', troops: 7500, defense: 4, farming: 2, trade: 2, drill: 64, support: 72 },
    jiangling: { owner: 'shu', troops: 13500, defense: 3, farming: 3, trade: 3, drill: 78, support: 76, isCapital: true },
    wuling: { owner: 'shu', troops: 6500, defense: 2, farming: 2, trade: 2, drill: 60, support: 68 },
    jiangxia: { owner: 'wu', troops: 11000, defense: 3, farming: 3, trade: 3, drill: 72, support: 72 },
    changsha: { owner: 'wu', troops: 9500, defense: 3, farming: 3, trade: 3, drill: 66, support: 70 },
    chaisang: { owner: 'wu', troops: 12000, defense: 3, farming: 3, trade: 4, drill: 74, support: 76, isCapital: true },
  },
  factionOverrides: {
    wei: { gold: 980, food: 1120, difficulty: 'challenging' },
    shu: { gold: 880, food: 1080, difficulty: 'hard' },
    wu: { gold: 1020, food: 1120, difficulty: 'normal' },
  },
  heroPlacements: {
    // Wei
    caoren: { faction: 'wei', cityId: 'xiangyang', status: 'active', level: 3, loyalty: 96 },
    wenpin: { faction: 'wei', cityId: 'xiangyang', status: 'active', level: 2, loyalty: 90 },
    yujin: { faction: 'wei', cityId: 'wan', status: 'active', level: 2, loyalty: 86 },
    caohong: { faction: 'wei', cityId: 'wan', status: 'active', level: 2, loyalty: 92 },
    // Shu
    guanyu: { faction: 'shu', cityId: 'jiangling', status: 'active', level: 4, loyalty: 100 },
    guanping: { faction: 'shu', cityId: 'jiangling', status: 'active', level: 2, loyalty: 98 },
    liaohua: { faction: 'shu', cityId: 'jiangling', status: 'active', level: 2, loyalty: 96 },
    mengda: { faction: 'shu', cityId: 'shangyong', status: 'active', level: 2, loyalty: 62 },
    liyan: { faction: 'shu', cityId: 'yongan', status: 'active', level: 2, loyalty: 84 },
    // Wu
    lumeng: { faction: 'wu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 96 },
    zhoutai: { faction: 'wu', cityId: 'jiangxia', status: 'active', level: 3, loyalty: 95 },
    luxun: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 3, loyalty: 94 },
    sunquan: { faction: 'wu', cityId: 'chaisang', status: 'active', level: 3, loyalty: 100 },
    ganning: { faction: 'wu', cityId: 'changsha', status: 'active', level: 3, loyalty: 90 },
  },
  diplomacyOverrides: {
    'shu-wei': { score: -85, status: 'war', truceTurnsLeft: 0 },
    'shu-wu': { score: 10, status: 'truce', truceTurnsLeft: 2 },
    'wei-wu': { score: 5, status: 'neutral', truceTurnsLeft: 0 },
  },
  fixedActionPoints: 3,
  mapFocus: {
    centerX: 512,
    centerY: 404,
    defaultZoom: 1.9,
    bounds: { minX: 315, maxX: 710, minY: 225, maxY: 575 },
  },
  victory: {
    maxTurns: 12,
    cityCountTarget: null,
    objectiveCityIds: ['xiangyang', 'jiangling', 'jiangxia'],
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
      en: 'Hold all 3 strongholds (Xiangyang, Jiangling, Jiangxia), hold 2 of 3 for 3 turns, or lead in VP after Month 12.',
      zh: '尽据三大要塞（襄阳、江陵、江夏），或连据其中二城满 3 回合，或第 12 月终局积分第一即胜。',
    },
  },
  features: {
    enableTechResearch: false,
    enableCitySpecialties: false,
    enableWanderingHeroes: false,
    enableGrandCoalition: false,
    startingLoadoutChoices: ['spyglass', 'gunpowder', 'medicine'],
    startingLoadoutPickCount: 1,
  },
  reinforcementWaves: [
    {
      id: 'xf_wave_yujin',
      triggerTurn: 3,
      faction: 'wei',
      cityId: 'wan',
      fallbackCityIds: ['xiangyang'],
      troops: 6000,
      goldBonus: 220,
      foodBonus: 260,
      headline: { en: 'Wei Vanguard Reaches Wan!', zh: '曹魏七军先头部队抵宛！' },
      description: {
        en: 'Northern supply columns reinforce Wan (+6,000 troops, +220 Gold, +260 Food).',
        zh: '中原援军抵达宛城，增兵 6,000，补给金 220、粮 260。',
      },
    },
    {
      id: 'xf_wave_xuhuang',
      triggerTurn: 4,
      faction: 'wei',
      cityId: 'wan',
      fallbackCityIds: ['xiangyang'],
      troops: 7000,
      heroIds: ['xuhuang'],
      headline: { en: 'Xu Huang Arrives with Wei Relief!', zh: '徐晃率中原劲旅驰援襄樊！' },
      description: {
        en: 'General Xu Huang rides south with 7,000 veterans to break the siege of Xiangyang.',
        zh: '五子良将徐晃统七千精兵南下解围！',
      },
    },
    {
      id: 'xf_wave_wu_fleet',
      triggerTurn: 5,
      faction: 'wu',
      cityId: 'chaisang',
      fallbackCityIds: ['jiangxia', 'changsha'],
      troops: 6500,
      goldBonus: 200,
      heroIds: ['lingtong', 'chengpu'],
      headline: { en: 'Jiangdong Second Fleet Mobilizes!', zh: '江东二线水师抵柴桑！' },
      description: {
        en: 'Ling Tong & veteran Cheng Pu arrive at Chaisang with 6,500 Yangtze marines.',
        zh: '凌统、程普率六千五百水师抵达柴桑增援东吴！',
      },
    },
    {
      id: 'xf_wave_shu_relief',
      triggerTurn: 6,
      faction: 'shu',
      cityId: 'yongan',
      fallbackCityIds: ['jiangling', 'wuling'],
      troops: 6500,
      foodBonus: 300,
      heroIds: ['zhaoyun', 'weiyan'],
      headline: { en: 'Hanzhong Relief Reaches Yong’an!', zh: '汉中援军顺江东下抵永安！' },
      description: {
        en: 'Zhao Yun & Wei Yan descend the Three Gorges to reinforce Shu’s Jingzhou front (+6,500 troops).',
        zh: '赵云、魏延奉汉中王之命东出三峡驰援永安（+6,500 精兵）！',
      },
    },
    {
      id: 'xf_wave_wei_grand',
      triggerTurn: 8,
      faction: 'wei',
      cityId: 'wan',
      fallbackCityIds: ['xiangyang'],
      troops: 6500,
      heroIds: ['simayi', 'zhangliao'],
      headline: { en: 'Cao Cao Sends Sima Yi & Zhang Liao!', zh: '曹操遣司马懿、张辽南下督战！' },
      description: {
        en: 'Wei’s elite southern reserve arrives at Wan (+6,500 troops) for the decisive autumn push.',
        zh: '司马懿、张辽统六千五百精锐抵宛，发起终局反攻！',
      },
    },
  ],
  introChronicle: (faction, chosenTechNames) => {
    const gadgetEn = chosenTechNames?.length ? ` Deployed Chrono-Loadout: ${chosenTechNames.map((t) => t.en).join(', ')}.` : '';
    const gadgetZh = chosenTechNames?.length ? ` 已携穿越奇器：【${chosenTechNames.map((t) => t.zh).join('、')}】。` : '';
    return {
      en: `Jul 219 AD — Turning Point: Battle of Xiangfan! You advise ${faction.name.en} across the 9-city Jingzhou theater.${gadgetEn} Seize 2 of 3 strongholds (Xiangyang, Jiangling, Jiangxia) for 3 months or lead in VP after Month 12!`,
      zh: `建安二十四年七月——【历史转折 · 襄樊之战】打响！你临危受命辅佐${faction.name.zh}征战荆襄九城。${gadgetZh}连据三大要塞（襄阳、江陵、江夏）中之二满三回合，或第 12 月积分第一者胜！`,
    };
  },
  pickStoryEvent: pickXiangfanStoryEvent,
  resolveStoryEvent: resolveXiangfanStoryEvent,
};
