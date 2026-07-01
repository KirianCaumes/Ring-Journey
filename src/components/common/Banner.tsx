/** A theme-aware notice card (permission prompts, journey complete, errors). */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from './ThemedText';
import { Glyph, GlyphName } from './Glyph';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, radii } from '../../theme/spacing';

export interface BannerProps {
  title: string;
  message?: string;
  icon?: GlyphName;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'normal' | 'alert';
}

export function Banner({
  title,
  message,
  icon,
  actionLabel,
  onAction,
  tone = 'normal',
}: BannerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const accent = tone === 'alert' ? colors.accent : colors.gold;
  return (
    <View style={[styles.card, { borderColor: accent }]}>
      <View style={styles.headerRow}>
        {icon && <Glyph name={icon} size={18} color={accent} />}
        <ThemedText variant="h2" tone="ink" style={styles.title}>
          {title}
        </ThemedText>
      </View>
      {message ? (
        <ThemedText variant="caption" tone="inkSoft" style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: pressed ? colors.accentDeep : accent },
          ]}>
          <ThemedText variant="caption" tone="onAccent" style={styles.actionText}>
            {actionLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderRadius: radii.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
    },
    headerRow: { flexDirection: 'row', alignItems: 'center' },
    title: { marginLeft: spacing.sm, flexShrink: 1 },
    message: { marginTop: spacing.xs, lineHeight: 17 },
    action: {
      alignSelf: 'flex-start',
      marginTop: spacing.md,
      paddingVertical: spacing.xs + 2,
      paddingHorizontal: spacing.md,
      borderRadius: radii.sm,
    },
    actionText: { letterSpacing: 0.5 },
  });
