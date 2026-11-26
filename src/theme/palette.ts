/**
 * "Paper & forest" — a professional light/dark palette. Warm paper (light) or
 * graphite (dark), with a muted forest-green accent. Both palettes expose the
 * SAME semantic keys so components are theme-agnostic.
 */
export interface Palette {
  bg: string; // page background
  surface: string; // cards / raised panels
  surfaceAlt: string; // pressed states / segmented controls
  headerBg: string; // sticky stage header + status-bar strip
  text: string; // primary text + line art
  textSoft: string; // secondary text
  textFaint: string; // upcoming / disabled
  hairline: string; // dividers / faint borders
  accent: string; // marker, active controls, progress
  accentSoft: string;
  accentDeep: string; // pressed accent
  onAccent: string; // text/icon on an accent surface
  gold: string; // landmark flourishes
  danger: string; // alerts + destructive actions (never stage-tinted)
  marker: string; // "you are here" ring
}

export const lightColors: Palette = {
  bg: '#f6f4ef',
  surface: '#ffffff',
  surfaceAlt: '#eceae3',
  headerBg: '#e7e4db',
  text: '#232626',
  textSoft: '#5c5f5a',
  textFaint: 'rgba(35,38,38,0.42)',
  hairline: 'rgba(35,38,38,0.14)',
  accent: '#2f6b4f',
  accentSoft: '#4f8a6b',
  accentDeep: '#24503c',
  onAccent: '#f4f7f3',
  gold: '#a9852f',
  danger: '#b3261e',
  marker: '#2f6b4f',
};

export const darkColors: Palette = {
  bg: '#16191a',
  surface: '#20262a',
  surfaceAlt: '#2a3237',
  headerBg: '#1b2124',
  text: '#eae7df',
  textSoft: '#a7ada6',
  textFaint: 'rgba(234,231,223,0.40)',
  hairline: 'rgba(234,231,223,0.14)',
  accent: '#4f8a6b',
  accentSoft: '#6fae8b',
  accentDeep: '#3c6b54',
  onAccent: '#0f1613',
  gold: '#c8a24c',
  danger: '#f2877b',
  marker: '#6fae8b',
};
