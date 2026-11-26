import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { fonts, fontSizes } from '../../theme/typography';

export type TextVariant = 'display' | 'h1' | 'h2' | 'body' | 'caption' | 'tiny';
export type TextTone =
  | 'ink'
  | 'inkSoft'
  | 'inkFaint'
  | 'accent'
  | 'gold'
  | 'danger'
  | 'onAccent';

export interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  children?: React.ReactNode;
}

const variantStyle: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: fontSizes.display },
  h1: { fontFamily: fonts.display, fontSize: fontSizes.h1 },
  h2: { fontFamily: fonts.bodyBold, fontSize: fontSizes.h2 },
  body: { fontFamily: fonts.body, fontSize: fontSizes.body },
  caption: { fontFamily: fonts.body, fontSize: fontSizes.caption },
  tiny: { fontFamily: fonts.body, fontSize: fontSizes.tiny },
};

const toneColor: Record<TextTone, keyof Palette> = {
  ink: 'text',
  inkSoft: 'textSoft',
  inkFaint: 'textFaint',
  accent: 'accent',
  gold: 'gold',
  danger: 'danger',
  onAccent: 'onAccent',
};

export function ThemedText({
  variant = 'body',
  tone = 'ink',
  style,
  children,
  ...rest
}: ThemedTextProps) {
  const { colors } = useTheme();
  return (
    <Text {...rest} style={[variantStyle[variant], { color: colors[toneColor[tone]] }, style]}>
      {children}
    </Text>
  );
}
