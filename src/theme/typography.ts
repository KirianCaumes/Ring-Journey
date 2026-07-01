/**
 * Bundled open-license serifs (in android/app/src/main/assets/fonts):
 *  - Cardo (Regular/Bold): readable classical serif for body + milepost text.
 *  - Marcellus SC: Roman small-caps for titles, stage names, the cartouche.
 *
 * On Android, fontFamily must match the .ttf file's base name.
 */
export const fonts = {
  body: 'Cardo-Regular',
  bodyBold: 'Cardo-Bold',
  display: 'MarcellusSC-Regular', // small-caps — used for headings/titles
} as const;

export const fontSizes = {
  display: 30,
  h1: 22,
  h2: 18,
  body: 15,
  caption: 12,
  tiny: 10,
} as const;

export const typography = {
  fonts,
  sizes: fontSizes,
} as const;

export type FontName = keyof typeof fonts;
