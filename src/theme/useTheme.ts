/** Own context (fed by JourneyProvider) so themed components don't re-render on every distance read. */
import { createContext, useContext } from 'react';
import { ThemeMode } from '../storage/types';
import { Palette } from './palette';

export interface Theme {
  colors: Palette;
  scheme: 'light' | 'dark';
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeContext = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used within a JourneyProvider');
  return theme;
}
