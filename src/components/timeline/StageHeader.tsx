import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { MapIcon } from '../common/MapIcon';
import { Stage, STAGE_EMBLEM } from '../../data/mileposts';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, layout } from '../../theme/spacing';
import { formatPercent } from '../../utils/format';

export interface StageHeaderProps {
  stage: Stage;
  stagePct: number;
  reached: boolean;
}

function StageHeaderBase({ stage, stagePct, reached }: StageHeaderProps) {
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
          <ThemedText variant="tiny" tone="inkSoft">
            {`STAGE ${stage.stage} · ${stage.lengthKm} KM · ${formatPercent(stagePct)}`}
          </ThemedText>
        </View>
      </View>
      <View style={styles.rule} />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {
      height: layout.stageHeaderHeight,
      backgroundColor: c.headerBg,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    titles: { marginLeft: spacing.md, flex: 1 },
    rule: { height: 1, backgroundColor: c.hairline },
  });

export const StageHeader = React.memo(StageHeaderBase);
