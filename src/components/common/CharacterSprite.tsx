/**
 * Renders an original pixel-art avatar as an SVG <Rect> grid — no external or
 * licensed art. The grid/legend data lives in ./characterSprites (kept free of
 * React/SVG so it can be unit-tested); this file just paints it.
 */
import React from 'react';
import Svg, { Rect } from 'react-native-svg';
import { CharacterId } from '../../storage/types';
import { COLS, ROWS, SPRITES } from './characterSprites';

export { CHARACTER_NAMES } from './characterSprites';

export interface CharacterSpriteProps {
  character: CharacterId;
  size?: number;
}

function CharacterSpriteBase({ character, size = 28 }: CharacterSpriteProps) {
  const { grid, legend } = SPRITES[character];
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const fill = legend[ch];
      if (!fill) continue;
      cells.push(
        <Rect key={`${r}-${c}`} x={c} y={r} width={1.02} height={1.02} fill={fill} />,
      );
    }
  }
  return (
    <Svg width={(size * COLS) / ROWS} height={size} viewBox={`0 0 ${COLS} ${ROWS}`}>
      {cells}
    </Svg>
  );
}

export const CharacterSprite = React.memo(CharacterSpriteBase);
