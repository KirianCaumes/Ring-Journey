/**
 * LotrJourney — walk the road of the One Ring.
 * Local-only walking tracker with a Paper & forest light/dark theme.
 */
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { JourneyProvider } from './src/hooks/JourneyProvider';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';
import { TimelineScreen } from './src/screens/TimelineScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { RootStackParamList } from './src/navigation/types';
import { useTheme } from './src/theme/useTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();

function Navigation(): React.JSX.Element {
  const { colors, scheme } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.headerBg, text: colors.text },
  };
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="Timeline" component={TimelineScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <JourneyProvider>
          <Navigation />
        </JourneyProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

export default App;
