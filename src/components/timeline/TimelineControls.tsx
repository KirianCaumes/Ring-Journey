/**
 * Floating navigation controls for the timeline, anchored to the bottom-right.
 * "Jump to current" recentres the list on the walker's current milepost;
 * "Back to top" returns to the full JourneyHeader. Each button is shown only
 * when it's useful, so the cluster stays out of the way when there's nothing
 * to do. Purely presentational — the imperative scrolling lives in the screen.
 */
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Glyph } from '../common/Glyph';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, radii } from '../../theme/spacing';

export interface TimelineControlsProps {
  onScrollCurrent: () => void;
  onScrollTop: () => void;
  showCurrent: boolean;
  showTop: boolean;
  bottomInset: number;
}

/** Diameter of each round control button. */
export const CONTROL_BUTTON_SIZE = 48;

/**
 * Vertical space the cluster reserves above the screen bottom when both buttons
 * are shown (bottom offset + two buttons + gap + a breathing margin). The
 * timeline pads its content by this much (plus the safe-area inset) so the last
 * mileposts can scroll clear of the controls instead of hiding behind them.
 */
export const CONTROLS_CLEARANCE =
  spacing.lg + CONTROL_BUTTON_SIZE * 2 + spacing.sm + spacing.lg;

function TimelineControlsBase({
  onScrollCurrent,
  onScrollTop,
  showCurrent,
  showTop,
  bottomInset,
}: TimelineControlsProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (!showCurrent && !showTop) return null;

  return (
    <View style={[styles.cluster, { bottom: bottomInset + spacing.lg }]} pointerEvents="box-none">
      {showCurrent ? (
        <Pressable
          onPress={onScrollCurrent}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Jump to current position"
          style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
          <Glyph name="locate" size={24} color={colors.onAccent} />
        </Pressable>
      ) : null}
      {showTop ? (
        <Pressable
          onPress={onScrollTop}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Scroll to top"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Glyph name="chevron-up" size={24} color={colors.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    cluster: {
      position: 'absolute',
      right: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
    },
    button: {
      width: CONTROL_BUTTON_SIZE,
      height: CONTROL_BUTTON_SIZE,
      borderRadius: radii.pill,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.hairline,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 3,
    },
    primary: { backgroundColor: c.accent, borderColor: c.accentDeep },
    pressed: { opacity: 0.6 },
  });

export const TimelineControls = React.memo(TimelineControlsBase);
