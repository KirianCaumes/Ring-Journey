import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { fonts, fontSizes } from '../../theme/typography';

export type TextVariant = 'display' | 'h1' | 'h2' | 'body' | 'caption' | 'tiny';
export type TextTone = 'ink' | 'inkSoft' | 'inkFaint' | 'accent' | 'gold' | 'onAccent';

export interface ThemedTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  children?: React.ReactNode;
}

const variantStyle: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: fontSizes.display, letterSpacing: 1 },
  h1: { fontFamily: fonts.display, fontSize: fontSizes.h1, letterSpacing: 0.5 },
  h2: { fontFamily: fonts.bodyBold, fontSize: fontSizes.h2 },
  body: { fontFamily: fonts.body, fontSize: fontSizes.body },
  caption: { fontFamily: fonts.body, fontSize: fontSizes.caption },
  tiny: { fontFamily: fonts.body, fontSize: fontSizes.tiny, letterSpacing: 0.5 },
};

export function ThemedText({
  variant = 'body',
  tone = 'ink',
  style,
  children,
  ...rest
}: ThemedTextProps) {
  const { colors } = useTheme();
  const toneColor: Record<TextTone, string> = {
    ink: colors.text,
    inkSoft: colors.textSoft,
    inkFaint: colors.textFaint,
    accent: colors.accent,
    gold: colors.gold,
    onAccent: colors.onAccent,
  };
  return (
    <Text {...rest} style={[variantStyle[variant], { color: toneColor[tone] }, style]}>
      {children}
    </Text>
  );
}
