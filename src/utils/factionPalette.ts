import type { FactionId, PlayableFactionId } from '../game/types.js';

/**
 * The realms' colours for everything drawn in 2D, 3D and UI, in one place.
 *
 * `cloth` dresses soldiers and banners in the duel and the war theater; `pigment` is the lighter
 * mineral wash the same realm gets on the campaign map's paper. Every zhuhou sits on its own
 * distinct mineral hue spaced around the colour wheel so multi-warlord maps stay crisp.
 */
export const FACTION_CLOTH: Record<FactionId, { cloth: string; trim: string; glyph: string }> = {
  wei: { cloth: '#2f5d8c', trim: '#e6c164', glyph: '魏' },
  shu: { cloth: '#2f6e49', trim: '#e8c864', glyph: '蜀' },
  wu: { cloth: '#a62c22', trim: '#f0c45c', glyph: '吴' },
  yuan: { cloth: '#9e721b', trim: '#f6de94', glyph: '袁' },
  dong: { cloth: '#542e69', trim: '#e2c07a', glyph: '董' },
  lubu: { cloth: '#872252', trim: '#f4c66c', glyph: '吕' },
  liubiao: { cloth: '#1f6c6c', trim: '#e4cf86', glyph: '表' },
  yuanshu: { cloth: '#617023', trim: '#efe092', glyph: '术' },
  mateng: { cloth: '#9e4f1c', trim: '#f0cb82', glyph: '马' },
  liuzhang: { cloth: '#3c457d', trim: '#e2cd88', glyph: '璋' },
  neutral: { cloth: '#635c51', trim: '#d8bc74', glyph: '汉' },
};

export const FACTION_PIGMENT: Record<FactionId, number> = {
  neutral: 0x9a8f78,
  wei: 0x4c78a8,
  shu: 0x438554,
  wu: 0xc2432f,
  yuan: 0xc89428,
  dong: 0x6c3f85,
  lubu: 0xa83268,
  liubiao: 0x2d8a8a,
  yuanshu: 0x7d8f32,
  mateng: 0xc96c2b,
  liuzhang: 0x525c9e,
};

export interface FactionUiVisuals {
  fill: string;
  roofLight: string;
  roofDark: string;
  stroke: string;
  badge: string;
  rim: string;
  plinth: string;
  ringClass: string;
  moteColor: string;
  moteGlow: string;
  moteDy: number;
}

export const FACTION_UI: Record<FactionId, FactionUiVisuals> = {
  wei: {
    fill: '#4c78a8',
    roofLight: '#6a94c2',
    roofDark: '#2d4a6c',
    stroke: '#b9d0e6',
    badge: '魏',
    rim: '#8fb2d6',
    plinth: '#3a5f8a',
    ringClass: 'border-[#4c78a8] ring-[#4c78a8]/30',
    moteColor: 'rgba(216, 232, 255, 0.85)',
    moteGlow: '0 0 6px rgba(130, 180, 240, 0.7)',
    moteDy: 40,
  },
  shu: {
    fill: '#438554',
    roofLight: '#5c9f6e',
    roofDark: '#295436',
    stroke: '#add4b6',
    badge: '蜀',
    rim: '#82ba90',
    plinth: '#346a43',
    ringClass: 'border-[#438554] ring-[#438554]/30',
    moteColor: 'rgba(182, 236, 198, 0.8)',
    moteGlow: '0 0 7px rgba(105, 198, 136, 0.65)',
    moteDy: -42,
  },
  wu: {
    fill: '#c2432f',
    roofLight: '#d4614c',
    roofDark: '#84281c',
    stroke: '#edb3a5',
    badge: '吴',
    rim: '#e18a77',
    plinth: '#a53323',
    ringClass: 'border-[#c2432f] ring-[#c2432f]/30',
    moteColor: 'rgba(255, 174, 120, 0.85)',
    moteGlow: '0 0 7px rgba(235, 98, 60, 0.75)',
    moteDy: -42,
  },
  yuan: {
    fill: '#c89428',
    roofLight: '#e0b24c',
    roofDark: '#7a5612',
    stroke: '#f2d99b',
    badge: '袁',
    rim: '#ebd082',
    plinth: '#9b7019',
    ringClass: 'border-[#c89428] ring-[#c89428]/30',
    moteColor: 'rgba(255, 232, 166, 0.85)',
    moteGlow: '0 0 7px rgba(220, 170, 52, 0.7)',
    moteDy: -36,
  },
  dong: {
    fill: '#6c3f85',
    roofLight: '#8e5da8',
    roofDark: '#3f2252',
    stroke: '#d6b6e6',
    badge: '董',
    rim: '#bf94d6',
    plinth: '#542e69',
    ringClass: 'border-[#6c3f85] ring-[#6c3f85]/30',
    moteColor: 'rgba(222, 186, 245, 0.8)',
    moteGlow: '0 0 7px rgba(140, 80, 176, 0.72)',
    moteDy: 42,
  },
  lubu: {
    fill: '#a83268',
    roofLight: '#c75287',
    roofDark: '#691b3f',
    stroke: '#f0b3ce',
    badge: '吕',
    rim: '#e089b0',
    plinth: '#872252',
    ringClass: 'border-[#a83268] ring-[#a83268]/30',
    moteColor: 'rgba(255, 178, 210, 0.85)',
    moteGlow: '0 0 8px rgba(210, 62, 130, 0.75)',
    moteDy: -46,
  },
  liubiao: {
    fill: '#2d8a8a',
    roofLight: '#4ca6a6',
    roofDark: '#1b5757',
    stroke: '#a3dfdf',
    badge: '表',
    rim: '#7ec9c9',
    plinth: '#1f6c6c',
    ringClass: 'border-[#2d8a8a] ring-[#2d8a8a]/30',
    moteColor: 'rgba(176, 240, 240, 0.8)',
    moteGlow: '0 0 7px rgba(56, 175, 175, 0.7)',
    moteDy: -34,
  },
  yuanshu: {
    fill: '#7d8f32',
    roofLight: '#9db04c',
    roofDark: '#4d591b',
    stroke: '#d5e0a2',
    badge: '术',
    rim: '#bfd177',
    plinth: '#617023',
    ringClass: 'border-[#7d8f32] ring-[#7d8f32]/30',
    moteColor: 'rgba(226, 240, 168, 0.8)',
    moteGlow: '0 0 6px rgba(154, 176, 62, 0.65)',
    moteDy: -34,
  },
  mateng: {
    fill: '#c96c2b',
    roofLight: '#e08b4c',
    roofDark: '#7d3e14',
    stroke: '#f2c19c',
    badge: '马',
    rim: '#e8a878',
    plinth: '#9e4f1c',
    ringClass: 'border-[#c96c2b] ring-[#c96c2b]/30',
    moteColor: 'rgba(255, 206, 164, 0.85)',
    moteGlow: '0 0 7px rgba(224, 126, 56, 0.72)',
    moteDy: 38,
  },
  liuzhang: {
    fill: '#525c9e',
    roofLight: '#737dbf',
    roofDark: '#303766',
    stroke: '#bcc3eb',
    badge: '璋',
    rim: '#9ca5de',
    plinth: '#3c457d',
    ringClass: 'border-[#525c9e] ring-[#525c9e]/30',
    moteColor: 'rgba(200, 208, 255, 0.8)',
    moteGlow: '0 0 6px rgba(102, 114, 196, 0.68)',
    moteDy: -34,
  },
  neutral: {
    fill: '#968a73',
    roofLight: '#c9bda2',
    roofDark: '#4c4438',
    stroke: '#d9cdb2',
    badge: '群',
    rim: '#c9bda2',
    plinth: '#635c51',
    ringClass: 'border-[#d4a853] ring-[#d4a853]/30',
    moteColor: 'rgba(232, 209, 153, 0.75)',
    moteGlow: '0 0 6px rgba(212, 168, 83, 0.6)',
    moteDy: -34,
  },
};

export const FACTION_COVER_ART: Record<PlayableFactionId, string> = {
  wei: '/art/bg_wei.jpg',
  shu: '/art/bg_shu.jpg',
  wu: '/art/bg_wu.jpg',
  yuan: '/art/bg_plains_siege.jpg',
  dong: '/art/bg_night_raid.jpg',
  lubu: '/art/bg_plains_siege.jpg',
  liubiao: '/art/bg_yangtze_river.jpg',
  yuanshu: '/art/bg_wei.jpg',
  mateng: '/art/bg_mountain_pass.jpg',
  liuzhang: '/art/bg_shu.jpg',
};
