/** 8-pt spacing scale + shared radii used across the app. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 4,
  md: 8,
  lg: 14,
  pill: 999,
} as const;

/**
 * Layout constants for the timeline. `nodeHeight` is the row's MINIMUM height
 * (rows grow to fit a 3-line description), so it's a baseline for spacing, not a
 * fixed height — the list intentionally omits getItemLayout and relies on
 * scrollToLocation + onScrollToIndexFailed instead.
 */
export const layout = {
  nodeHeight: 88,
  stageHeaderHeight: 64,
  railGutter: 56, // left column width holding the rail + node dot/icon
  dotSize: 16,
  landmarkIconSize: 30,
  markerSize: 26,
} as const;

export type Spacing = keyof typeof spacing;
