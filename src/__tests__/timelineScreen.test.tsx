jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('react-native-background-fetch', () => ({
  __esModule: true,
  default: { configure: jest.fn(), start: jest.fn(), stop: jest.fn(), finish: jest.fn() },
}));
jest.mock('react-native-health-connect', () => ({}));
jest.mock('@notifee/react-native', () => ({ __esModule: true, default: {} }));
jest.mock('react-native-share', () => ({ __esModule: true, default: { open: jest.fn() } }));
jest.mock('react-native-view-shot', () => ({
  __esModule: true,
  default: 'ViewShot',
  captureRef: jest.fn(),
}));

import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { TimelineScreen } from '../screens/TimelineScreen';
import { JourneyProvider } from '../hooks/JourneyProvider';
import { MockHealthConnectService } from '../services/healthConnect/MockHealthConnectService';
import { MockNotificationService } from '../services/notifications/MockNotificationService';

describe('TimelineScreen jump to current', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('jumps towards an unmeasured row, then gives up instead of retrying forever', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(
        <JourneyProvider
          service={new MockHealthConnectService()}
          notifications={new MockNotificationService()}>
          <TimelineScreen {...({ navigation: { navigate: jest.fn() } } as any)} />
        </JourneyProvider>,
      );
    });

    // No layout happens under jest, so every row counts as unmeasured.
    const scrollTo = jest.fn();
    tree.root.findByType(ScrollView).instance.getScrollResponder.mockReturnValue({ scrollTo });
    const locate = tree.root.findByProps({ accessibilityLabel: 'Jump to current position' });
    await act(async () => {
      locate.props.onPress();
      jest.advanceTimersByTime(10_000);
    });

    expect(scrollTo).toHaveBeenCalledTimes(5);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ animated: false }));
  });
});
