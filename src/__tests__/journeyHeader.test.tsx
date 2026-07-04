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

function render(): string {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<JourneyHeader {...baseProps} />);
  });
  return JSON.stringify(tree.toJSON());
}

describe('JourneyHeader', () => {
  it('renders the title and walked distance', () => {
    const json = render();
    expect(json).toContain('Ring Journey');
    expect(json).toContain('km');
  });

  it('does not render an "Updated" sync line', () => {
    expect(render()).not.toContain('Updated');
  });
});
