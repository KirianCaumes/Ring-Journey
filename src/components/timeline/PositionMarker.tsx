/** The "you are here" marker — the chosen character on a soft accent base. */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CharacterSprite } from '../common/CharacterSprite';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { CharacterId } from '../../storage/types';

export interface PositionMarkerProps {
  character: CharacterId;
  size?: number;
}

export function PositionMarker({ character, size = 34 }: PositionMarkerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors, size), [colors, size]);
  return (
    <View style={styles.halo}>
      <View style={styles.base}>
        <CharacterSprite character={character} size={size - 8} />
      </View>
    </View>
  );
}

const makeStyles = (c: Palette, size: number) => {
  const base = size + 6;
  const halo = size + 16;
  return StyleSheet.create({
    halo: {
      width: halo,
      height: halo,
      borderRadius: halo / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.accentSoft + '2e', // faint accent glow
    },
    base: {
      width: base,
      height: base,
      borderRadius: base / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 2,
      borderColor: c.accent,
    },
  });
};
