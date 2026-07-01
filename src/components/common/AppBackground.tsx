/** Flat, theme-aware page background. Minimal and professional — no frame. */
import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { useTheme } from '../../theme/useTheme';

export interface AppBackgroundProps extends ViewProps {
  children?: React.ReactNode;
}

export function AppBackground({ children, style, ...rest }: AppBackgroundProps) {
  const { colors } = useTheme();
  return (
    <View {...rest} style={[styles.root, { backgroundColor: colors.bg }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
