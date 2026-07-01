import { stageTint } from '../theme/stageTint';
import { lightColors, darkColors, Palette } from '../theme/palette';

const HEX = /^#[0-9a-f]{6}$/i;
const ACCENT_KEYS: (keyof Palette)[] = ['accent', 'accentSoft', 'accentDeep', 'marker'];

describe('stageTint', () => {
  it('preserves every non-accent key from the base palette', () => {
    const t = stageTint(lightColors, 'light', 3);
    expect(t.bg).toBe(lightColors.bg);
    expect(t.text).toBe(lightColors.text);
    expect(t.surface).toBe(lightColors.surface);
    expect(t.hairline).toBe(lightColors.hairline);
    expect(t.gold).toBe(lightColors.gold);
    expect(t.onAccent).toBe(lightColors.onAccent);
  });

  it('gives each of the four stages a distinct accent', () => {
    const accents = [1, 2, 3, 4].map(s => stageTint(lightColors, 'light', s).accent);
    expect(new Set(accents).size).toBe(4);
  });

  it('leaves stage 1 (the Shire) on the base accent', () => {
    expect(stageTint(lightColors, 'light', 1).accent).toBe(lightColors.accent);
    expect(stageTint(darkColors, 'dark', 1).accent).toBe(darkColors.accent);
  });

  it('clamps out-of-range stages to 1..4', () => {
    expect(stageTint(lightColors, 'light', 0).accent).toBe(stageTint(lightColors, 'light', 1).accent);
    expect(stageTint(lightColors, 'light', 9).accent).toBe(stageTint(lightColors, 'light', 4).accent);
  });

  it('returns valid hex for the whole accent family in both schemes', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const base = scheme === 'light' ? lightColors : darkColors;
      for (const stage of [1, 2, 3, 4]) {
        const t = stageTint(base, scheme, stage);
        for (const key of ACCENT_KEYS) expect(t[key]).toMatch(HEX);
      }
    }
  });
});
