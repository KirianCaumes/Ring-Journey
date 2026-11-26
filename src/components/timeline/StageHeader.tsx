import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { MapIcon } from '../common/MapIcon';
import { Stage, STAGE_EMBLEM } from '../../data/mileposts';
import { DistanceUnit } from '../../storage/types';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, layout } from '../../theme/spacing';
import { formatDistance, formatPercent } from '../../utils/format';

export interface StageHeaderProps {
  stage: Stage;
  stagePct: number;
  reached: boolean;
  unit: DistanceUnit;
}

function StageHeaderBase({ stage, stagePct, reached, unit }: StageHeaderProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.wrap}>
      <View style={styles.rule} />
      <View style={styles.row}>
        <MapIcon
          name={STAGE_EMBLEM[stage.stage]}
          size={26}
          color={reached ? colors.accent : colors.textSoft}
        />
        <View style={styles.titles}>
          <ThemedText variant="h1" tone="ink">
            {stage.name}
          </ThemedText>
          <ThemedText variant="caption" tone="inkSoft">
            {`Stage ${stage.stage} · ${formatDistance(stage.lengthKm, unit)} · ${formatPercent(stagePct)}`}
          </ThemedText>
        </View>
      </View>
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${stagePct * 100}%` }]} />
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {
      minHeight: layout.stageHeaderHeight,
      backgroundColor: c.headerBg,
      justifyContent: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    titles: { marginLeft: spacing.md, flex: 1 },
    rule: { height: 1, backgroundColor: c.hairline },
    // The bottom rule doubles as the stage's progress bar.
    progress: { height: 2, backgroundColor: c.hairline },
    progressFill: { height: '100%', backgroundColor: c.accent },
  });

export const StageHeader = React.memo(StageHeaderBase);
