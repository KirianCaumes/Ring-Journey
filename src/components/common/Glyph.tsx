/** Small functional UI glyphs (play, pause, settings…) drawn as SVG. */
import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect, G } from 'react-native-svg';
import { useTheme } from '../../theme/useTheme';

export type GlyphName =
  | 'play'
  | 'pause'
  | 'cog'
  | 'chevron-left'
  | 'chevron-up'
  | 'locate'
  | 'info'
  | 'refresh'
  | 'alert'
  | 'share'
  | 'lock';

export interface GlyphProps {
  name: GlyphName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

type StrokeStyle = {
  stroke: string;
  strokeWidth: number;
  strokeLinecap: 'round';
  strokeLinejoin: 'round';
  fill: string;
};

/** A single toothed cog: body ring, radial teeth, and a hub hole. */
function gear(
  cx: number,
  cy: number,
  teeth: number,
  rBody: number,
  rTip: number,
  hub: number,
  s: StrokeStyle,
): React.ReactNode {
  const spokes: React.ReactNode[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    spokes.push(
      <Line
        key={`t-${cx}-${cy}-${i}`}
        x1={+(cx + Math.cos(a) * rBody).toFixed(2)}
        y1={+(cy + Math.sin(a) * rBody).toFixed(2)}
        x2={+(cx + Math.cos(a) * rTip).toFixed(2)}
        y2={+(cy + Math.sin(a) * rTip).toFixed(2)}
        {...s}
      />,
    );
  }
  return (
    <G key={`g-${cx}-${cy}`}>
      <Circle cx={cx} cy={cy} r={rBody} {...s} />
      {spokes}
      <Circle cx={cx} cy={cy} r={hub} {...s} />
    </G>
  );
}

export function Glyph({ name, size = 24, color, strokeWidth = 2 }: GlyphProps) {
  const { colors } = useTheme();
  const c = color ?? colors.text;
  const stroke = {
    stroke: c,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  let body: React.ReactNode;
  switch (name) {
    case 'play':
      body = <Polygon points="7,5 7,19 19,12" fill={c} />;
      break;
    case 'pause':
      body = (
        <G fill={c}>
          <Path d="M7 5 h3.2 v14 h-3.2 z" />
          <Path d="M13.8 5 h3.2 v14 h-3.2 z" />
        </G>
      );
      break;
    case 'cog': {
      // Two interlocking toothed cogs (settings/machinery).
      const cogStroke = { ...stroke, strokeWidth: Math.min(strokeWidth, 1.6) };
      body = (
        <G>
          {gear(8.6, 9, 8, 3.3, 5.2, 1.4, cogStroke)}
          {gear(16, 16, 6, 2.2, 3.8, 0.9, cogStroke)}
        </G>
      );
      break;
    }
    case 'chevron-left':
      body = <Polyline points="15,5 8,12 15,19" {...stroke} />;
      break;
    case 'chevron-up':
      body = <Polyline points="5,15 12,8 19,15" {...stroke} />;
      break;
    case 'locate':
      // Crosshair — reads as "recenter / find me".
      body = (
        <G {...stroke}>
          <Circle cx={12} cy={12} r={5} />
          <Line x1={12} y1={1.5} x2={12} y2={4} />
          <Line x1={12} y1={20} x2={12} y2={22.5} />
          <Line x1={1.5} y1={12} x2={4} y2={12} />
          <Line x1={20} y1={12} x2={22.5} y2={12} />
          <Circle cx={12} cy={12} r={0.6} fill={c} />
        </G>
      );
      break;
    case 'info':
      body = (
        <G {...stroke}>
          <Circle cx={12} cy={12} r={9} />
          <Line x1={12} y1={11} x2={12} y2={16.5} />
          <Circle cx={12} cy={7.8} r={0.4} fill={c} />
        </G>
      );
      break;
    case 'refresh':
      body = (
        <G {...stroke}>
          <Path d="M19 8 a8 8 0 1 0 1.5 6" />
          <Polyline points="19,3 19,8 14,8" />
        </G>
      );
      break;
    case 'alert':
      body = (
        <G {...stroke}>
          <Path d="M12 3 L22 20 H2 Z" />
          <Line x1={12} y1={9} x2={12} y2={14} />
          <Circle cx={12} cy={17} r={0.5} fill={c} />
        </G>
      );
      break;
    case 'share':
      body = (
        <G {...stroke}>
          <Circle cx={6} cy={12} r={2.4} />
          <Circle cx={17} cy={6} r={2.4} />
          <Circle cx={17} cy={18} r={2.4} />
          <Line x1={8.1} y1={10.9} x2={14.9} y2={7.1} />
          <Line x1={8.1} y1={13.1} x2={14.9} y2={16.9} />
        </G>
      );
      break;
    case 'lock':
      body = (
        <G {...stroke}>
          <Path d="M8 10 V7.5 a4 4 0 0 1 8 0 V10" />
          <Rect x={5.5} y={10} width={13} height={9.5} rx={2} />
        </G>
      );
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
