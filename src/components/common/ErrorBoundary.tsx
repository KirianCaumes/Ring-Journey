/**
 * Root error boundary. Catches render-time throws anywhere below it so a bug
 * shows a calm recovery screen instead of a blank/crashed app in release.
 *
 * The boundary sits ABOVE JourneyProvider, so its fallback must not use
 * useTheme()/ThemedText (those read the journey context and would throw). It
 * paints itself from the raw palette + the OS colour scheme instead.
 */
import React from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { darkColors, lightColors } from '../../theme/palette';
import { fonts, fontSizes } from '../../theme/typography';

interface State {
  error: Error | null;
}

function ErrorFallback() {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;
  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Text style={[styles.title, { color: colors.text }]}>The road is blocked</Text>
      <Text style={[styles.message, { color: colors.textSoft }]}>
        Something went wrong. Please reopen the app — your journey is saved.
      </Text>
    </View>
  );
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render(): React.ReactNode {
    if (this.state.error) return <ErrorFallback />;
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title: { fontFamily: fonts.display, fontSize: fontSizes.h1, letterSpacing: 0.5, textAlign: 'center' },
  message: { fontFamily: fonts.body, fontSize: fontSizes.body, marginTop: 8, textAlign: 'center', lineHeight: 22 },
});
