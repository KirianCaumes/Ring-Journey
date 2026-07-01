/**
 * One row of the vertical timeline: a left gutter with the connecting rail and
 * a node marker (plain dot, landmark icon, or — at the current position — the
 * chosen character), and the milepost text with its cumulative distance.
 *
 * The gutter is a flex column (rail · node · rail) so a row can grow to fit a
 * three-line description while the connecting line still reaches both edges.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '../common/ThemedText';
import { MapIcon } from '../common/MapIcon';
import { PositionMarker } from './PositionMarker';
import { Milepost } from '../../data/mileposts';
import { CharacterId, DistanceUnit } from '../../storage/types';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, layout } from '../../theme/spacing';
import { formatDistance } from '../../utils/format';

export interface MilepostNodeProps {
  milepost: Milepost;
  walkedKm: number;
  currentId: string | null;
  unit: DistanceUnit;
  character: CharacterId;
  isFirst: boolean;
  isLast: boolean;
}

const RAIL_GAP = 10; // gap between the rail and the node marker
const MARKER_SIZE = 34;

function MilepostNodeBase({
  milepost,
  walkedKm,
  currentId,
  unit,
  character,
  isFirst,
  isLast,
}: MilepostNodeProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const isCurrent = milepost.id === currentId;
  const reached = milepost.absKm <= walkedKm;
  const isUpcoming = !reached;

  const textTone = isUpcoming ? 'inkFaint' : 'ink';
  // Solid (non-alpha) colour for upcoming icons: a semi-transparent stroke
  // darkens wherever paths cross, which read as muddy overlaps.
  const iconColor = isUpcoming ? colors.textSoft : colors.text;

  return (
    <View style={styles.row}>
      <View style={styles.gutter}>
        <View
          style={[
            styles.railSeg,
            reached ? styles.railSolid : styles.railDashed,
            isFirst && styles.railHidden,
          ]}
        />
        <View style={styles.nodeSlot}>
          {isCurrent ? (
            <PositionMarker character={character} size={MARKER_SIZE} />
          ) : milepost.icon ? (
            <View style={[styles.iconBubble, isUpcoming && styles.iconBubbleUpcoming]}>
              <MapIcon name={milepost.icon} size={layout.landmarkIconSize} color={iconColor} />
            </View>
          ) : (
            <View style={[styles.dot, isUpcoming ? styles.dotUpcoming : styles.dotReached]} />
          )}
        </View>
        <View
          style={[
            styles.railSeg,
            reached && !isCurrent ? styles.railSolid : styles.railDashed,
            isLast && styles.railHidden,
          ]}
        />
      </View>

      <View style={styles.content}>
        <ThemedText variant="tiny" tone={isUpcoming ? 'inkFaint' : 'accent'} style={styles.km}>
          {formatDistance(milepost.absKm, unit).toUpperCase()}
        </ThemedText>
        <ThemedText
          variant={milepost.landmark ? 'h2' : 'body'}
          tone={textTone}
          numberOfLines={3}
          style={milepost.interpolated ? styles.faintItalic : undefined}>
          {milepost.description}
        </ThemedText>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: { minHeight: layout.nodeHeight, flexDirection: 'row' },
    gutter: { width: layout.railGutter, alignItems: 'center' },
    railSeg: { width: 2, flexGrow: 1, flexBasis: 0 },
    railSolid: { backgroundColor: c.accent },
    railDashed: {
      width: 0,
      backgroundColor: 'transparent',
      borderLeftWidth: 2,
      borderColor: c.hairline,
      borderStyle: 'dashed',
    },
    railHidden: { backgroundColor: 'transparent', borderLeftWidth: 0 },
    nodeSlot: {
      marginVertical: RAIL_GAP,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBubble: {
      width: layout.landmarkIconSize + 8,
      height: layout.landmarkIconSize + 8,
      borderRadius: (layout.landmarkIconSize + 8) / 2,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.hairline,
    },
    iconBubbleUpcoming: { borderColor: 'transparent', backgroundColor: 'transparent' },
    dot: {
      width: layout.dotSize,
      height: layout.dotSize,
      borderRadius: layout.dotSize / 2,
    },
    dotReached: { backgroundColor: c.accent },
    dotUpcoming: {
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.textFaint,
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      paddingVertical: spacing.sm,
      paddingRight: spacing.lg,
      paddingLeft: spacing.xs,
    },
    km: { marginBottom: 2 },
    faintItalic: { fontStyle: 'italic' },
  });

export const MilepostNode = React.memo(MilepostNodeBase);
