export type NeonThemeId = 'cyberpunk' | 'midnight' | 'toxic';

export interface NeonTheme {
  id: NeonThemeId;
  name: string;
  badge: string;
  tagline: string;
  bgGradientClass: string;
  containerBorderClass: string;
  containerShadowClass: string;
  primaryGlow: string;
  secondaryGlow: string;
  gridStroke: string;
  ceilingColor: string;
  floorColor: string;
  wallDefault: {
    base: string;
    baseAlt: string;
    highlightTop: string;
    highlightLeft: string;
    shadowBottom: string;
    shadowRight: string;
    innerFace: string;
    innerGlint: string;
  };
  wallMatched: {
    base: string;
    baseAlt: string;
    highlightTop: string;
    highlightLeft: string;
    shadowBottom: string;
    shadowRight: string;
    innerFace: string;
    innerGlint: string;
    glow: string;
    color: string;
    laserCap: string;
  };
  wallWarning: {
    glow: string;
    color: string;
    laserCap: string;
  };
  sparkPalette: string[];
  themeBtnBorder: string;
  themeBtnText: string;
}

export const NEON_THEMES: Record<NeonThemeId, NeonTheme> = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Pink',
    badge: '🌸 PINK',
    tagline: 'Pink & Yellow Glow',
    bgGradientClass: 'from-[#180820] via-[#100416] to-[#07010a]',
    containerBorderClass: 'border-pink-500/30',
    containerShadowClass: 'shadow-[0_0_45px_rgba(244,63,94,0.22)]',
    primaryGlow: '#f43f5e',
    secondaryGlow: '#eab308',
    gridStroke: 'rgba(244, 63, 94, 0.07)',
    ceilingColor: '#f43f5e',
    floorColor: '#eab308',
    wallDefault: {
      base: '#220b1b',
      baseAlt: '#1a0815',
      highlightTop: 'rgba(244, 63, 94, 0.55)',
      highlightLeft: 'rgba(244, 63, 94, 0.35)',
      shadowBottom: '#0e030b',
      shadowRight: '#080106',
      innerFace: '#2d0e24',
      innerGlint: 'rgba(244, 63, 94, 0.12)',
    },
    wallMatched: {
      base: '#2e2004',
      baseAlt: '#231802',
      highlightTop: 'rgba(250, 204, 21, 0.9)',
      highlightLeft: 'rgba(250, 204, 21, 0.7)',
      shadowBottom: '#140c01',
      shadowRight: '#0a0600',
      innerFace: '#3b2a06',
      innerGlint: 'rgba(250, 204, 21, 0.2)',
      glow: 'rgba(250, 204, 21, 0.75)',
      color: '#fbbf24',
      laserCap: '#fde047',
    },
    wallWarning: {
      glow: 'rgba(244, 63, 94, 0.55)',
      color: '#f43f5e',
      laserCap: '#fb7185',
    },
    sparkPalette: ['#f43f5e', '#fb7185', '#fde047', '#eab308', '#ffffff', '#c026d3', '#fae8ff'],
    themeBtnBorder: 'border-pink-400',
    themeBtnText: 'text-pink-300',
  },

  midnight: {
    id: 'midnight',
    name: 'Midnight Blue',
    badge: '💎 BLUE',
    tagline: 'Cyan & Sapphire Glow',
    bgGradientClass: 'from-[#0b1328] via-[#070d1c] to-[#03060e]',
    containerBorderClass: 'border-cyan-500/30',
    containerShadowClass: 'shadow-[0_0_45px_rgba(0,240,255,0.22)]',
    primaryGlow: '#00f0ff',
    secondaryGlow: '#3b82f6',
    gridStroke: 'rgba(0, 240, 255, 0.07)',
    ceilingColor: '#00f0ff',
    floorColor: '#3b82f6',
    wallDefault: {
      base: '#11182e',
      baseAlt: '#0c1223',
      highlightTop: 'rgba(0, 240, 255, 0.45)',
      highlightLeft: 'rgba(0, 240, 255, 0.3)',
      shadowBottom: '#060912',
      shadowRight: '#03050a',
      innerFace: '#17213e',
      innerGlint: 'rgba(0, 240, 255, 0.1)',
    },
    wallMatched: {
      base: '#042738',
      baseAlt: '#031e2b',
      highlightTop: 'rgba(56, 189, 248, 0.9)',
      highlightLeft: 'rgba(56, 189, 248, 0.7)',
      shadowBottom: '#01121b',
      shadowRight: '#010a0f',
      innerFace: '#08364e',
      innerGlint: 'rgba(56, 189, 248, 0.22)',
      glow: 'rgba(0, 240, 255, 0.75)',
      color: '#38bdf8',
      laserCap: '#7dd3fc',
    },
    wallWarning: {
      glow: 'rgba(59, 130, 246, 0.55)',
      color: '#3b82f6',
      laserCap: '#60a5fa',
    },
    sparkPalette: ['#00f0ff', '#38bdf8', '#3b82f6', '#60a5fa', '#ffffff', '#93c5fd', '#bae6fd'],
    themeBtnBorder: 'border-cyan-400',
    themeBtnText: 'text-cyan-300',
  },

  toxic: {
    id: 'toxic',
    name: 'Toxic Green',
    badge: '☣️ GREEN',
    tagline: 'Lime & Emerald Glow',
    bgGradientClass: 'from-[#0d1c10] via-[#08130a] to-[#020703]',
    containerBorderClass: 'border-lime-500/30',
    containerShadowClass: 'shadow-[0_0_45px_rgba(132,204,22,0.22)]',
    primaryGlow: '#84cc16',
    secondaryGlow: '#10b981',
    gridStroke: 'rgba(132, 204, 22, 0.07)',
    ceilingColor: '#84cc16',
    floorColor: '#10b981',
    wallDefault: {
      base: '#132115',
      baseAlt: '#0e1910',
      highlightTop: 'rgba(132, 204, 22, 0.45)',
      highlightLeft: 'rgba(132, 204, 22, 0.3)',
      shadowBottom: '#060b07',
      shadowRight: '#030604',
      innerFace: '#192e1d',
      innerGlint: 'rgba(132, 204, 22, 0.1)',
    },
    wallMatched: {
      base: '#063821',
      baseAlt: '#042a19',
      highlightTop: 'rgba(52, 211, 153, 0.9)',
      highlightLeft: 'rgba(52, 211, 153, 0.7)',
      shadowBottom: '#021a0f',
      shadowRight: '#010f09',
      innerFace: '#0a4b2c',
      innerGlint: 'rgba(52, 211, 153, 0.22)',
      glow: 'rgba(16, 185, 129, 0.75)',
      color: '#34d399',
      laserCap: '#6ee7b7',
    },
    wallWarning: {
      glow: 'rgba(234, 179, 8, 0.55)',
      color: '#eab308',
      laserCap: '#facc15',
    },
    sparkPalette: ['#84cc16', '#a3e635', '#10b981', '#34d399', '#ffffff', '#bef264', '#d9f99d'],
    themeBtnBorder: 'border-lime-400',
    themeBtnText: 'text-lime-300',
  },
};

export const THEME_OPTIONS: { id: NeonThemeId; name: string; badge: string; color: string }[] = [
  { id: 'toxic', name: 'Toxic Green', badge: '☣️ Green', color: '#84cc16' },
  { id: 'midnight', name: 'Midnight Blue', badge: '💎 Blue', color: '#00f0ff' },
  { id: 'cyberpunk', name: 'Cyberpunk Pink', badge: '🌸 Pink', color: '#f43f5e' },
];
