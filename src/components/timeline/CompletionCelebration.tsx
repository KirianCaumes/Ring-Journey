/**
 * A small full-screen celebration shown once the journey reaches Mount Doom.
 * Drawn in the app's palette (gold flourishes on the paper/graphite ground);
 * dismissable so the traveller can return to the timeline.
 */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '../common/ThemedText';
import { MapIcon } from '../common/MapIcon';
import { CharacterSprite } from '../common/CharacterSprite';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { CharacterId, DistanceUnit } from '../../storage/types';
import { spacing, radii } from '../../theme/spacing';
import { formatDistance } from '../../utils/format';

// Scattered four-point sparkles (position within the overlay + size).
const SPARKS: { x: `${number}%`; y: `${number}%`; s: number }[] = [
  { x: '13%', y: '16%', s: 16 },
  { x: '80%', y: '13%', s: 22 },
  { x: '26%', y: '30%', s: 12 },
  { x: '74%', y: '31%', s: 15 },
  { x: '50%', y: '8%', s: 18 },
];

function Spark({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z"
        fill={color}
      />
    </Svg>
  );
}

export interface CompletionCelebrationProps {
  character: CharacterId;
  totalKm: number;
  unit: DistanceUnit;
  overshoot: boolean;
  onDismiss: () => void;
  onShare: () => void;
}

export function CompletionCelebration({
  character,
  totalKm,
  unit,
  overshoot,
  onDismiss,
  onShare,
}: CompletionCelebrationProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View
      style={[
        styles.overlay,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}>
      {SPARKS.map((sp, i) => (
        <View key={i} style={[styles.spark, { left: sp.x, top: sp.y }]} pointerEvents="none">
          <Spark size={sp.s} color={colors.gold} />
        </View>
      ))}

      <View style={styles.card}>
        <View style={styles.emblem}>
          <MapIcon name="volcano" size={76} color={colors.gold} />
        </View>
        <ThemedText variant="display" tone="ink" style={styles.title}>
          The Ring is Destroyed
        </ThemedText>
        <View style={styles.hero}>
          <CharacterSprite character={character} size={76} />
        </View>
        <ThemedText variant="body" tone="inkSoft" style={styles.message}>
          {overshoot
            ? `You walked beyond Mount Doom itself — ${formatDistance(
                totalKm,
                unit,
              )} and more. The quest is fulfilled.`
            : `You walked ${formatDistance(
                totalKm,
                unit,
              )} to the Sammath Naur and cast the Ring into the fire. The quest is fulfilled.`}
        </ThemedText>
        <View style={styles.actions}>
          <Pressable
            onPress={onShare}
            style={({ pressed }) => [styles.button, styles.secondary, pressed && { opacity: 0.7 }]}>
            <ThemedText variant="h2" tone="ink">
              Share
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={onDismiss}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: pressed ? colors.accentDeep : colors.accent },
            ]}>
            <ThemedText variant="h2" tone="onAccent">
              Continue
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: c.bg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
    },
    spark: { position: 'absolute' },
    card: { alignItems: 'center', maxWidth: 360 },
    emblem: { marginBottom: spacing.md },
    title: { textAlign: 'center', marginBottom: spacing.lg },
    hero: { marginBottom: spacing.lg },
    message: { textAlign: 'center', lineHeight: 22, marginBottom: spacing.xl },
    actions: { flexDirection: 'row', gap: spacing.md },
    button: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: radii.pill,
    },
    secondary: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.hairline,
    },
  });
