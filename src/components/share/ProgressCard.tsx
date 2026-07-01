/**
 * The shareable "how far I've walked" card. A self-contained, fixed-width panel
 * drawn in the app's (stage-tinted) palette so it captures cleanly to a PNG.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { MapIcon } from '../common/MapIcon';
import { CharacterSprite } from '../common/CharacterSprite';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, radii } from '../../theme/spacing';
import { ProgressResult } from '../../progress/progressEngine';
import { CharacterId, DistanceUnit } from '../../storage/types';
import { STAGE_EMBLEM } from '../../data/mileposts';
import { buildShareSummary } from './shareSummary';

export const CARD_WIDTH = 320;

export interface ProgressCardProps {
  character: CharacterId;
  progress: ProgressResult;
  unit: DistanceUnit;
  dateISO: string;
}

export function ProgressCard({ character, progress, unit, dateISO }: ProgressCardProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const s = buildShareSummary(progress, unit, dateISO);
  const pctWidth = `${Math.round(progress.overallPct * 100)}%` as const;

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <MapIcon name={STAGE_EMBLEM[progress.currentStage.stage]} size={22} color={colors.accent} />
        <ThemedText variant="h2" tone="ink" style={styles.title}>
          {s.title}
        </ThemedText>
      </View>

      <View style={styles.hero}>
        <CharacterSprite character={character} size={88} />
      </View>

      <ThemedText variant="h1" tone="ink" style={styles.stage}>
        {s.stageName}
      </ThemedText>

      <View style={styles.track}>
        <View style={[styles.fill, { width: pctWidth }]} />
      </View>

      <ThemedText variant="body" tone="accent" style={styles.distance}>
        {`${s.distanceLabel} of ${s.totalLabel} · ${s.pctLabel}`}
      </ThemedText>
      <ThemedText variant="caption" tone="inkSoft" style={styles.near}>
        {s.nearLabel}
      </ThemedText>

      <View style={styles.footer}>
        <ThemedText variant="tiny" tone="inkFaint">
          {s.dateLabel}
        </ThemedText>
        <ThemedText variant="tiny" tone="inkFaint">
          Ring Journey
        </ThemedText>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      width: CARD_WIDTH,
      backgroundColor: c.bg,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: c.hairline,
      padding: spacing.xl,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    title: { marginLeft: spacing.sm },
    hero: { alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.md },
    stage: { textAlign: 'center', marginBottom: spacing.md },
    track: {
      height: 8,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceAlt,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.hairline,
    },
    fill: { height: '100%', backgroundColor: c.accent, borderRadius: radii.pill },
    distance: { textAlign: 'center', marginTop: spacing.md },
    near: { textAlign: 'center', marginTop: 2 },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.lg,
    },
  });
