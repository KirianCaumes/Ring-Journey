/**
 * Original pen-and-ink line-art glyphs for landmark mileposts and stage
 * emblems — drawn in the map's ink so the timeline reads like the parchment.
 * All paths are hand-authored here (no external/licensed art). 24x24 viewBox.
 */
import React from 'react';
import Svg, { Circle, Line, Path, Polygon, G } from 'react-native-svg';
import { MapIconName } from '../../data/mileposts';
import { useTheme } from '../../theme/useTheme';

export interface MapIconProps {
  name: MapIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

function glyph(name: MapIconName, c: string, sw: number): React.ReactNode {
  const common = {
    stroke: c,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  switch (name) {
    case 'ring':
      return (
        <G {...common}>
          <Circle cx={12} cy={13} r={6.5} />
          <Circle cx={12} cy={13} r={3} />
          <Path d="M10 5.5 L12 3 L14 5.5" />
        </G>
      );
    case 'tree':
      return (
        <G {...common}>
          <Polygon points="12,3 16.5,10.5 7.5,10.5" />
          <Polygon points="12,8.5 18.5,18 5.5,18" />
          <Line x1={12} y1={18} x2={12} y2={22} />
        </G>
      );
    case 'house':
      return (
        <G {...common}>
          <Path d="M4 12 L12 5 L20 12" />
          <Path d="M6 11 V21 H18 V11" />
          <Path d="M10 21 V15 a2 2 0 0 1 4 0 V21" />
        </G>
      );
    case 'tower':
      return (
        <G {...common}>
          <Path d="M8.5 21 V8 H10 V6 H11.5 V8 H12.5 V6 H14 V8 H15.5 V21" />
          <Path d="M11 21 V16 a1 1 0 0 1 2 0 V21" />
          <Line x1={12} y1={10.5} x2={12} y2={13.5} />
        </G>
      );
    case 'bridge':
      return (
        <G {...common}>
          <Path d="M3 16 Q12 6 21 16" />
          <Line x1={2.5} y1={16} x2={21.5} y2={16} />
          <Line x1={6} y1={16} x2={6} y2={20} />
          <Line x1={18} y1={16} x2={18} y2={20} />
          <Line x1={12} y1={11} x2={12} y2={16} />
        </G>
      );
    case 'mountain':
      return (
        <G {...common}>
          <Polygon points="2.5,20 9,7 13,14 16,8.5 21.5,20" />
          <Path d="M6.7 12.7 L9 9 L11 12.5" />
          <Path d="M14.3 12 L16 8.8 L17.6 12" />
        </G>
      );
    case 'gate':
      return (
        <G {...common}>
          <Path d="M4 21 V6 H20 V21" />
          <Path d="M8 21 V10 a4 4 0 0 1 8 0 V21" />
          <Line x1={12} y1={10.5} x2={12} y2={21} />
        </G>
      );
    case 'boat':
      return (
        <G {...common}>
          <Path d="M3 14 Q12 21 21 14" />
          <Line x1={12} y1={3} x2={12} y2={14} />
          <Path d="M12 4.5 L18 12.5 L12 12.5" />
        </G>
      );
    case 'pillars':
      return (
        <G {...common}>
          <Polygon points="6.5,7 10.5,7 8.5,4" />
          <Path d="M6.5 21 V7 H10.5 V21" />
          <Polygon points="13.5,7 17.5,7 15.5,4" />
          <Path d="M13.5 21 V7 H17.5 V21" />
        </G>
      );
    case 'marsh':
      return (
        <G {...common}>
          <Path d="M3 13 q3 -2.5 6 0 t6 0 t6 0" />
          <Path d="M3 17 q3 -2.5 6 0 t6 0 t6 0" />
          <Path d="M8 13 V6" />
          <Path d="M9.5 8 L8 7 L6.5 8" />
          <Path d="M15 13 V5" />
          <Path d="M16.5 7 L15 6 L13.5 7" />
        </G>
      );
    case 'eye':
      return (
        <G {...common}>
          <Path d="M2.5 12 Q12 5 21.5 12 Q12 19 2.5 12 Z" />
          <Line x1={12} y1={8.7} x2={12} y2={15.3} />
        </G>
      );
    case 'spider':
      return (
        <G {...common}>
          <Circle cx={12} cy={12} r={3.2} />
          <Path d="M9 10 L4.5 7 M9 12 L3.5 12 M9 14 L4.5 17.5" />
          <Path d="M15 10 L19.5 7 M15 12 L20.5 12 M15 14 L19.5 17.5" />
          <Path d="M10.5 9.2 L9.5 5.5 M13.5 9.2 L14.5 5.5" />
        </G>
      );
    case 'volcano':
      return (
        <G {...common}>
          <Polygon points="3.5,20 9,9 15,9 20.5,20" />
          <Path d="M11 8 Q10 5.5 11.6 4 M13.2 8 Q14.2 5.8 12.7 4.2" />
          <Path d="M9.5 13 l2 2 l2 -2 l2 2" />
        </G>
      );
    case 'sword':
      return (
        <G {...common}>
          <Line x1={12} y1={3} x2={12} y2={15} />
          <Line x1={8.5} y1={15} x2={15.5} y2={15} />
          <Line x1={12} y1={15} x2={12} y2={19.5} />
          <Circle cx={12} cy={20.5} r={1.4} />
        </G>
      );
    default:
      return <Circle cx={12} cy={12} r={5} {...common} />;
  }
}

export function MapIcon({ name, size = 28, color, strokeWidth = 1.6 }: MapIconProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {glyph(name, color ?? colors.text, strokeWidth)}
    </Svg>
  );
}
