/**
 * Floating navigation controls for the timeline, anchored to the bottom-right.
 * "Jump to current" recentres the list on the walker's current milepost;
 * "Back to top" returns to the full JourneyHeader. Each button fades in only
 * when it's useful, so the cluster stays out of the way when there's nothing
 * to do. Purely presentational — the imperative scrolling lives in the screen.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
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

function Control({
  visible,
  onPress,
  label,
  style,
  children,
}: {
  visible: boolean;
  onPress: () => void;
  label: string;
  style: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const shown = useRef(new Animated.Value(visible ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(shown, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: false, // height can't run on the native driver
    }).start();
  }, [visible, shown]);

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[
        slot.base,
        {
          // The slot collapses too, so the other button glides into place.
          height: shown.interpolate({
            inputRange: [0, 1],
            outputRange: [0, CONTROL_BUTTON_SIZE + spacing.sm],
          }),
          opacity: shown,
          transform: [{ scale: shown.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        },
      ]}>
      <Pressable
        onPress={onPress}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [style, pressed && slot.pressed]}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

const slot = StyleSheet.create({
  base: { justifyContent: 'flex-end' },
  pressed: { opacity: 0.6 },
});

function TimelineControlsBase({
  onScrollCurrent,
  onScrollTop,
  showCurrent,
  showTop,
  bottomInset,
}: TimelineControlsProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={[styles.cluster, { bottom: bottomInset + spacing.lg }]} pointerEvents="box-none">
      <Control
        visible={showCurrent}
        onPress={onScrollCurrent}
        label="Jump to current position"
        style={[styles.button, styles.primary]}>
        <Glyph name="locate" size={24} color={colors.onAccent} />
      </Control>
      <Control
        visible={showTop}
        onPress={onScrollTop}
        label="Scroll to top"
        style={styles.button}>
        <Glyph name="chevron-up" size={24} color={colors.text} />
      </Control>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    cluster: {
      position: 'absolute',
      right: spacing.lg,
      alignItems: 'center',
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
  });

export const TimelineControls = React.memo(TimelineControlsBase);
