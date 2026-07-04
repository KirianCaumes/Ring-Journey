jest.mock('../theme/useTheme', () => {
  const { lightColors } = require('../theme/palette');
  return {
    useTheme: () => ({ colors: lightColors, scheme: 'light', mode: 'system', setMode: () => {} }),
  };
});

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { JourneyHeader } from '../components/timeline/JourneyHeader';
import { computeProgress } from '../progress/progressEngine';

const baseProps = {
  progress: computeProgress(2),
  unit: 'km' as const,
  playing: true,
  started: true,
  onOpenSettings: () => {},
  onShare: () => {},
};

function renderHeader(lastUpdatedLabel: string | null): string {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <JourneyHeader {...baseProps} lastUpdatedLabel={lastUpdatedLabel} />,
    );
  });
  return JSON.stringify(tree.toJSON());
}

describe('JourneyHeader sync indicator', () => {
  it('shows the "Updated" line when a label is provided', () => {
    expect(renderHeader('just now')).toContain('Updated just now');
  });

  it('hides the "Updated" line before the first read (label null)', () => {
    expect(renderHeader(null)).not.toContain('Updated');
  });
});
