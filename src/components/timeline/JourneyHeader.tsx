import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { Glyph } from '../common/Glyph';
import { ProgressResult } from '../../progress/progressEngine';
import { DistanceUnit } from '../../storage/types';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, radii } from '../../theme/spacing';
import { formatDistance, formatPercent, locationLine, shortName } from '../../utils/format';

export interface JourneyHeaderProps {
  progress: ProgressResult;
  unit: DistanceUnit;
  playing: boolean;
  started: boolean;
  onOpenSettings: () => void;
  onShare: () => void;
}

export function JourneyHeader({
  progress,
  unit,
  playing,
  started,
  onOpenSettings,
  onShare,
}: JourneyHeaderProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { walkedKm, totalKm, overallPct, lastPassed, next, distanceToNextKm, isComplete } =
    progress;

  const statusLabel = !started ? 'Not started' : playing ? 'Walking' : 'Paused';

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <ThemedText variant="display" tone="ink" style={styles.title}>
          Ring Journey
        </ThemedText>
        <Pressable
          onPress={onShare}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Share progress"
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.6 }]}>
          <Glyph name="share" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={onOpenSettings}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.6 }]}>
          <Glyph name="cog" size={24} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <ThemedText variant="h1" tone="accent">
          {formatDistance(walkedKm, unit, 2)}
        </ThemedText>
        <ThemedText variant="caption" tone="inkSoft" style={styles.ofTotal}>
          {`of ${formatDistance(totalKm, unit)} · ${formatPercent(overallPct)}`}
        </ThemedText>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.statusDot, { backgroundColor: playing ? colors.accent : colors.textFaint }]} />
        <ThemedText variant="caption" tone="inkSoft">
          {statusLabel}
        </ThemedText>
        <ThemedText variant="caption" tone="inkSoft" style={styles.location} numberOfLines={1}>
          {`· ${locationLine(lastPassed, next, isComplete)}`}
        </ThemedText>
      </View>

      {next && distanceToNextKm != null ? (
        <ThemedText variant="caption" tone="inkSoft" style={styles.next} numberOfLines={1}>
          {`${formatDistance(distanceToNextKm, unit, 1)} to ${shortName(next)}`}
        </ThemedText>
      ) : null}

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${overallPct * 100}%` }]} />
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
      backgroundColor: c.bg,
    },
    topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    title: { flex: 1, lineHeight: 36 },
    gear: { padding: spacing.xs, marginLeft: spacing.sm },
    statsRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.sm },
    ofTotal: { marginLeft: spacing.sm },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.xs },
    location: { marginLeft: spacing.xs, flexShrink: 1 },
    next: { marginTop: 2 },
    track: {
      height: 6,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceAlt,
      marginTop: spacing.md,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.hairline,
    },
    fill: { height: '100%', backgroundColor: c.accent, borderRadius: radii.pill },
  });
