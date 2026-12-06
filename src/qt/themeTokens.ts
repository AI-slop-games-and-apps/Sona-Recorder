export type ThemeSeedId = 'teal' | 'indigo' | 'forest' | 'cobalt';

export interface MaterialScheme {
  surface: string;
  surfaceLow: string;
  surfaceContainer: string;
  surfaceHigh: string;
  surfaceElevated: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  record: string;
  onRecord: string;
  recordContainer: string;
  onRecordContainer: string;
}

export interface ThemeSeedDefinition {
  id: ThemeSeedId;
  label: string;
  swatch: string;
  qtMaterialAccent: string;
  light: MaterialScheme;
  dark: MaterialScheme;
}

export const MATERIAL_THEME_SEEDS: Record<ThemeSeedId, ThemeSeedDefinition> = {
  teal: {
    id: 'teal',
    label: 'Deep Teal',
    swatch: '#006874',
    qtMaterialAccent: 'Material.Teal',
    light: {
      surface: '#F7F9FA',
      surfaceLow: '#EFF3F5',
      surfaceContainer: '#E7ECEF',
      surfaceHigh: '#DFE6EA',
      surfaceElevated: '#FFFFFF',
      onSurface: '#141C21',
      onSurfaceVariant: '#4A5760',
      outline: '#707D86',
      outlineVariant: '#CFD8DE',
      primary: '#006874',
      onPrimary: '#FFFFFF',
      primaryContainer: '#CFEFF4',
      onPrimaryContainer: '#00363D',
      secondaryContainer: '#DBE6EB',
      onSecondaryContainer: '#1F333B',
      record: '#C62828',
      onRecord: '#FFFFFF',
      recordContainer: '#FFDAD6',
      onRecordContainer: '#410002',
    },
    dark: {
      surface: '#0F1417',
      surfaceLow: '#151B1F',
      surfaceContainer: '#1C2328',
      surfaceHigh: '#242D33',
      surfaceElevated: '#192025',
      onSurface: '#E3EBEF',
      onSurfaceVariant: '#A6B4BD',
      outline: '#7E8D96',
      outlineVariant: '#303C44',
      primary: '#67D4E4',
      onPrimary: '#00363D',
      primaryContainer: '#004F58',
      onPrimaryContainer: '#CFEFF4',
      secondaryContainer: '#273840',
      onSecondaryContainer: '#D3E5EC',
      record: '#EF4444',
      onRecord: '#FFFFFF',
      recordContainer: '#5C1414',
      onRecordContainer: '#FFDAD6',
    },
  },
  indigo: {
    id: 'indigo',
    label: 'Slate Indigo',
    swatch: '#3B5BA9',
    qtMaterialAccent: 'Material.Indigo',
    light: {
      surface: '#F8F9FC',
      surfaceLow: '#F0F2F8',
      surfaceContainer: '#E8ECF4',
      surfaceHigh: '#DFE4F0',
      surfaceElevated: '#FFFFFF',
      onSurface: '#171B26',
      onSurfaceVariant: '#4D5566',
      outline: '#737B8C',
      outlineVariant: '#D2D7E3',
      primary: '#3B5BA9',
      onPrimary: '#FFFFFF',
      primaryContainer: '#DAE2FF',
      onPrimaryContainer: '#0D2663',
      secondaryContainer: '#E0E4F2',
      onSecondaryContainer: '#252E47',
      record: '#C62828',
      onRecord: '#FFFFFF',
      recordContainer: '#FFDAD6',
      onRecordContainer: '#410002',
    },
    dark: {
      surface: '#11131A',
      surfaceLow: '#171A23',
      surfaceContainer: '#1E222D',
      surfaceHigh: '#262B38',
      surfaceElevated: '#1B1F29',
      onSurface: '#E4E7F2',
      onSurfaceVariant: '#AAB1C4',
      outline: '#828A9E',
      outlineVariant: '#33394A',
      primary: '#ADC6FF',
      onPrimary: '#0D2663',
      primaryContainer: '#23428F',
      onPrimaryContainer: '#DAE2FF',
      secondaryContainer: '#2D344A',
      onSecondaryContainer: '#DBE1F5',
      record: '#EF4444',
      onRecord: '#FFFFFF',
      recordContainer: '#5C1414',
      onRecordContainer: '#FFDAD6',
    },
  },
  forest: {
    id: 'forest',
    label: 'Pine Sage',
    swatch: '#2B6A45',
    qtMaterialAccent: 'Material.Green',
    light: {
      surface: '#F7FAF7',
      surfaceLow: '#EEF4F0',
      surfaceContainer: '#E6EEE8',
      surfaceHigh: '#DDE7E0',
      surfaceElevated: '#FFFFFF',
      onSurface: '#151E18',
      onSurfaceVariant: '#49584E',
      outline: '#6E7F74',
      outlineVariant: '#CEDAD2',
      primary: '#2B6A45',
      onPrimary: '#FFFFFF',
      primaryContainer: '#C8F1D5',
      onPrimaryContainer: '#07391E',
      secondaryContainer: '#DCE7DF',
      onSecondaryContainer: '#203528',
      record: '#C62828',
      onRecord: '#FFFFFF',
      recordContainer: '#FFDAD6',
      onRecordContainer: '#410002',
    },
    dark: {
      surface: '#0F1511',
      surfaceLow: '#151C18',
      surfaceContainer: '#1C2520',
      surfaceHigh: '#242F29',
      surfaceElevated: '#19211C',
      onSurface: '#E2ECE5',
      onSurfaceVariant: '#A4B5AA',
      outline: '#7C8E82',
      outlineVariant: '#303E35',
      primary: '#8CD7A7',
      onPrimary: '#07391E',
      primaryContainer: '#15522F',
      onPrimaryContainer: '#C8F1D5',
      secondaryContainer: '#283B2F',
      onSecondaryContainer: '#D4E6DA',
      record: '#EF4444',
      onRecord: '#FFFFFF',
      recordContainer: '#5C1414',
      onRecordContainer: '#FFDAD6',
    },
  },
  cobalt: {
    id: 'cobalt',
    label: 'Nordic Cobalt',
    swatch: '#1D5FA7',
    qtMaterialAccent: 'Material.Blue',
    light: {
      surface: '#F7F9FC',
      surfaceLow: '#EEF3F8',
      surfaceContainer: '#E6ECF3',
      surfaceHigh: '#DDE5EE',
      surfaceElevated: '#FFFFFF',
      onSurface: '#151C24',
      onSurfaceVariant: '#4A5663',
      outline: '#707D8B',
      outlineVariant: '#CFD8E2',
      primary: '#1D5FA7',
      onPrimary: '#FFFFFF',
      primaryContainer: '#D4E6FF',
      onPrimaryContainer: '#002B57',
      secondaryContainer: '#DCE5F0',
      onSecondaryContainer: '#1F3144',
      record: '#C62828',
      onRecord: '#FFFFFF',
      recordContainer: '#FFDAD6',
      onRecordContainer: '#410002',
    },
    dark: {
      surface: '#0F141A',
      surfaceLow: '#151B22',
      surfaceContainer: '#1C242D',
      surfaceHigh: '#242E39',
      surfaceElevated: '#182028',
      onSurface: '#E3EAF2',
      onSurfaceVariant: '#A6B3C2',
      outline: '#7E8D9D',
      outlineVariant: '#303D4B',
      primary: '#9ECAFF',
      onPrimary: '#002B57',
      primaryContainer: '#0C4786',
      onPrimaryContainer: '#D4E6FF',
      secondaryContainer: '#273647',
      onSecondaryContainer: '#D3E1F0',
      record: '#EF4444',
      onRecord: '#FFFFFF',
      recordContainer: '#5C1414',
      onRecordContainer: '#FFDAD6',
    },
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;

  if (d === 0) {
    return { h: 0, s: 0, l };
  }

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
      break;
  }
  return { h: (h / 6) * 360, s, l };
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const light = clamp(l, 0, 1);

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * Generates a full Material 3 tonal palette from an OS accent hex color
 * (e.g. Android Material You or Debian xdg-desktop-portal accent color).
 */
export function generateMaterialSchemeFromHex(accentHex: string, isDark: boolean): MaterialScheme {
  const rgb = hexToRgb(accentHex) ?? { r: 29, g: 95, b: 167 };
  const { h, s } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const accentSat = clamp(s < 0.12 ? 0.38 : s, 0.28, 0.78);
  const neutralSat = clamp(accentSat * 0.16, 0.04, 0.14);

  if (!isDark) {
    return {
      surface: hslToHex(h, neutralSat, 0.975),
      surfaceLow: hslToHex(h, neutralSat, 0.945),
      surfaceContainer: hslToHex(h, neutralSat, 0.915),
      surfaceHigh: hslToHex(h, neutralSat, 0.885),
      surfaceElevated: '#FFFFFF',
      onSurface: hslToHex(h, neutralSat * 1.4, 0.11),
      onSurfaceVariant: hslToHex(h, neutralSat * 1.1, 0.34),
      outline: hslToHex(h, neutralSat, 0.49),
      outlineVariant: hslToHex(h, neutralSat, 0.83),
      primary: hslToHex(h, accentSat, 0.33),
      onPrimary: '#FFFFFF',
      primaryContainer: hslToHex(h, clamp(accentSat * 0.85, 0.3, 0.72), 0.89),
      onPrimaryContainer: hslToHex(h, accentSat, 0.15),
      secondaryContainer: hslToHex(h, clamp(accentSat * 0.35, 0.12, 0.32), 0.89),
      onSecondaryContainer: hslToHex(h, clamp(accentSat * 0.45, 0.14, 0.35), 0.19),
      record: '#C62828',
      onRecord: '#FFFFFF',
      recordContainer: '#FFDAD6',
      onRecordContainer: '#410002',
    };
  }

  return {
    surface: hslToHex(h, neutralSat * 1.3, 0.08),
    surfaceLow: hslToHex(h, neutralSat * 1.3, 0.11),
    surfaceContainer: hslToHex(h, neutralSat * 1.3, 0.145),
    surfaceHigh: hslToHex(h, neutralSat * 1.3, 0.185),
    surfaceElevated: hslToHex(h, neutralSat * 1.3, 0.125),
    onSurface: hslToHex(h, neutralSat, 0.91),
    onSurfaceVariant: hslToHex(h, neutralSat, 0.71),
    outline: hslToHex(h, neutralSat, 0.55),
    outlineVariant: hslToHex(h, neutralSat * 1.1, 0.24),
    primary: hslToHex(h, clamp(accentSat * 0.92, 0.38, 0.82), 0.74),
    onPrimary: hslToHex(h, accentSat, 0.15),
    primaryContainer: hslToHex(h, clamp(accentSat * 0.82, 0.32, 0.68), 0.27),
    onPrimaryContainer: hslToHex(h, clamp(accentSat * 0.85, 0.35, 0.75), 0.91),
    secondaryContainer: hslToHex(h, clamp(accentSat * 0.35, 0.14, 0.3), 0.22),
    onSecondaryContainer: hslToHex(h, clamp(accentSat * 0.38, 0.14, 0.32), 0.88),
    record: '#EF4444',
    onRecord: '#FFFFFF',
    recordContainer: '#5C1414',
    onRecordContainer: '#FFDAD6',
  };
}

/**
 * Probes the browser's CSS Level 4 `AccentColor` system color (mapped to OS
 * accent on Android Material You, Linux/Debian desktop portals, macOS, Windows).
 */
export function detectSystemAccentColor(): string | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }
  try {
    const probe = document.createElement('span');
    probe.style.color = 'AccentColor';
    probe.style.position = 'fixed';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    document.body.appendChild(probe);
    const computed = window.getComputedStyle(probe).color;
    probe.remove();

    const match = computed.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/i);
    if (!match) return null;
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    // Ignore pure black/white unstyled fallbacks
    if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
      return null;
    }
    return rgbToHex(r, g, b);
  } catch {
    return null;
  }
}

export function detectSystemDarkPreference(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveMaterialScheme(options: {
  seedId: ThemeSeedId;
  isDark: boolean;
  followSystemTheme: boolean;
  systemAccentHex?: string | null;
}): MaterialScheme {
  if (options.followSystemTheme && options.systemAccentHex) {
    return generateMaterialSchemeFromHex(options.systemAccentHex, options.isDark);
  }
  return options.isDark
    ? MATERIAL_THEME_SEEDS[options.seedId].dark
    : MATERIAL_THEME_SEEDS[options.seedId].light;
}

export function applyMaterialThemeToRoot(
  seedId: ThemeSeedId,
  isDark: boolean,
  followSystemTheme = false,
  systemAccentHex: string | null = null
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  const scheme = resolveMaterialScheme({
    seedId,
    isDark,
    followSystemTheme,
    systemAccentHex,
  });

  const entries: Array<[string, string]> = [
    ['--m3-surface', scheme.surface],
    ['--m3-surface-low', scheme.surfaceLow],
    ['--m3-surface-container', scheme.surfaceContainer],
    ['--m3-surface-high', scheme.surfaceHigh],
    ['--m3-surface-elevated', scheme.surfaceElevated],
    ['--m3-on-surface', scheme.onSurface],
    ['--m3-on-surface-variant', scheme.onSurfaceVariant],
    ['--m3-outline', scheme.outline],
    ['--m3-outline-variant', scheme.outlineVariant],
    ['--m3-primary', scheme.primary],
    ['--m3-on-primary', scheme.onPrimary],
    ['--m3-primary-container', scheme.primaryContainer],
    ['--m3-on-primary-container', scheme.onPrimaryContainer],
    ['--m3-secondary-container', scheme.secondaryContainer],
    ['--m3-on-secondary-container', scheme.onSecondaryContainer],
    ['--m3-record', scheme.record],
    ['--m3-on-record', scheme.onRecord],
    ['--m3-record-container', scheme.recordContainer],
    ['--m3-on-record-container', scheme.onRecordContainer],
  ];

  for (const [key, value] of entries) {
    root.style.setProperty(key, value);
  }
}
