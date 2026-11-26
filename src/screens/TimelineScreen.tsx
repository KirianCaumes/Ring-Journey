import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  SectionList,
  StatusBar,
  StyleSheet,
  View,
  ViewToken,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/common/AppBackground';
import { JourneyHeader } from '../components/timeline/JourneyHeader';
import { StageHeader } from '../components/timeline/StageHeader';
import { MilepostNode } from '../components/timeline/MilepostNode';
import { CompletionCelebration } from '../components/timeline/CompletionCelebration';
import { ShareCardModal } from '../components/share/ShareCardModal';
import { Banner } from '../components/common/Banner';
import { ThemedText } from '../components/common/ThemedText';
import { TimelineControls, CONTROLS_CLEARANCE } from '../components/timeline/TimelineControls';
import { useJourney } from '../hooks/JourneyProvider';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { useTheme } from '../theme/useTheme';
import { shouldCelebrate } from '../progress/celebration';
import { isUnlocked } from '../data/characters';
import { MILEPOSTS, STAGES, Stage, Milepost } from '../data/mileposts';
import { spacing } from '../theme/spacing';

interface SectionData {
  stage: Stage;
  data: Milepost[];
}

type TimelineScreenProps = NativeStackScreenProps<RootStackParamList, 'Timeline'>;

const SECTIONS: SectionData[] = STAGES.map(stage => ({
  stage,
  data: MILEPOSTS.filter(m => m.stage === stage.stage),
}));

// id -> position for "jump to current"
const LOCATION: Record<string, { sectionIndex: number; itemIndex: number }> = {};
SECTIONS.forEach((s, sectionIndex) =>
  s.data.forEach((m, itemIndex) => {
    LOCATION[m.id] = { sectionIndex, itemIndex };
  }),
);

// A row peeking in at the edge doesn't count as "on screen".
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

export function TimelineScreen({ navigation }: TimelineScreenProps) {
  const { progress, playing, health, state, refreshDistance } = useJourney();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  // Pull-to-refresh: force a Health Connect re-read and re-check permission.
  const run = useCallback(
    () => Promise.all([refreshDistance(), health.refresh()]),
    [refreshDistance, health],
  );
  const { refreshing, onRefresh } = usePullToRefresh(run);

  const unit = state?.settings.unit ?? 'km';
  const started = (state?.sessions.length ?? 0) > 0;
  const walkedKm = progress.walkedKm;
  const currentId = progress.lastPassed?.id ?? null;
  // Fall back to Frodo if the chosen avatar isn't unlocked yet (e.g. after a reset).
  const chosen = state?.settings.character ?? 'frodo';
  const character = isUnlocked(chosen, walkedKm) ? chosen : 'frodo';

  // Show the celebration once per completion; re-arm if the journey is reset.
  const [celebrationDismissed, setCelebrationDismissed] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => {
    if (!progress.isComplete) setCelebrationDismissed(false);
  }, [progress.isComplete]);

  const listRef = useRef<SectionList<Milepost, SectionData>>(null);

  // Whether the full JourneyHeader has scrolled out of view. Drives the
  // back-to-top button. `scrolledRef` mirrors it for the throttled onScroll
  // guard so we only setState on a threshold crossing.
  const [scrolled, setScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const headerHeight = useRef(180); // measured via onLayout; fallback until then

  // Hides the locate button while the current milepost is on screen; refs because the list wants a stable callback.
  const [currentVisible, setCurrentVisible] = useState(false);
  const currentIdRef = useRef(currentId);
  currentIdRef.current = currentId;
  const viewableIds = useRef(new Set<unknown>());
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      viewableIds.current = new Set(viewableItems.map(v => v.item?.id));
      setCurrentVisible(viewableIds.current.has(currentIdRef.current));
    },
    [],
  );
  useEffect(() => {
    setCurrentVisible(viewableIds.current.has(currentId));
  }, [currentId]);

  const scrollToCurrent = useCallback(() => {
    const loc = currentId ? LOCATION[currentId] : undefined;
    if (!loc) return;
    listRef.current?.scrollToLocation({
      sectionIndex: loc.sectionIndex,
      // A section's sticky header is index 0, so +1 targets the item itself.
      itemIndex: loc.itemIndex + 1,
      // Land the current step flush under the sticky StageHeader, which
      // scrollToLocation already accounts for.
      viewPosition: 0,
      animated: true,
    });
  }, [currentId]);

  // scrollToLocation only reaches measured rows: for a farther one, jump to an estimate so it renders, then retry.
  const retries = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const onScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      if (retries.current <= 0) return;
      retries.current -= 1;
      listRef.current?.getScrollResponder()?.scrollTo({
        y: headerHeight.current + info.averageItemLength * info.index,
        animated: false,
      });
      retryTimer.current = setTimeout(scrollToCurrent, 100);
    },
    [scrollToCurrent],
  );

  const jumpToCurrent = useCallback(() => {
    retries.current = 5;
    scrollToCurrent();
  }, [scrollToCurrent]);

  const cancelJump = useCallback(() => {
    retries.current = 0;
    clearTimeout(retryTimer.current);
  }, []);
  useEffect(() => cancelJump, [cancelJump]);

  const scrollToTop = useCallback(() => {
    listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true });
  }, []);

  const onHeaderLayout = useCallback((e: LayoutChangeEvent) => {
    headerHeight.current = e.nativeEvent.layout.height;
  }, []);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    // Reveal the back-to-top button once the full header has scrolled away;
    // hysteresis avoids flicker at the boundary.
    const threshold = headerHeight.current;
    if (!scrolledRef.current && y >= threshold) {
      scrolledRef.current = true;
      setScrolled(true);
    } else if (scrolledRef.current && y < threshold - 8) {
      scrolledRef.current = false;
      setScrolled(false);
    }
  }, []);

  const renderItem = useCallback(
    ({ item, index, section }: { item: Milepost; index: number; section: SectionData }) => (
      <MilepostNode
        milepost={item}
        reached={item.absKm <= walkedKm}
        isCurrent={item.id === currentId}
        unit={unit}
        character={character}
        isFirst={index === 0}
        isLast={index === section.data.length - 1}
      />
    ),
    [walkedKm, currentId, unit, character],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: SectionData }) => {
      const { stage } = section;
      const stagePct = Math.max(0, Math.min(1, (walkedKm - stage.offsetKm) / stage.lengthKm));
      return (
        <StageHeader
          stage={stage}
          stagePct={stagePct}
          reached={walkedKm >= stage.offsetKm}
          unit={unit}
        />
      );
    },
    [walkedKm, unit],
  );

  const header = (
    <View onLayout={onHeaderLayout}>
      <JourneyHeader
        progress={progress}
        unit={unit}
        playing={playing}
        started={started}
        onOpenSettings={() => navigation.navigate('Settings')}
        onShare={() => setShareOpen(true)}
      />
      <StatusBanners />
    </View>
  );

  // Fills the space the floating controls would otherwise leave blank at the end
  // of the list, and gives the journey a quiet sign-off. Its height clears the
  // controls so the final mileposts stay readable above them.
  const footer = (
    <View style={[styles.footer, { minHeight: CONTROLS_CLEARANCE + insets.bottom }]}>
      <View style={[styles.footerRule, { backgroundColor: colors.hairline }]} />
      <ThemedText variant="caption" tone="inkSoft">
        The Road goes ever on and on…
      </ThemedText>
    </View>
  );

  return (
    <AppBackground>
      <StatusBar
        backgroundColor={colors.headerBg}
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.headerBg }]} edges={['top']}>
        <SectionList
          ref={listRef}
          sections={SECTIONS}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          stickySectionHeadersEnabled
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
              progressBackgroundColor={colors.headerBg}
            />
          }
          initialNumToRender={20}
          windowSize={11}
          removeClippedSubviews
          onScroll={onScroll}
          scrollEventThrottle={16}
          onScrollBeginDrag={cancelJump}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={VIEWABILITY}
          style={[styles.list, { backgroundColor: colors.bg }]}
          onScrollToIndexFailed={onScrollToIndexFailed}
        />
        <TimelineControls
          onScrollCurrent={jumpToCurrent}
          onScrollTop={scrollToTop}
          showCurrent={currentId != null && !currentVisible}
          showTop={scrolled}
          bottomInset={insets.bottom}
        />
      </SafeAreaView>
      {shouldCelebrate(progress, celebrationDismissed) ? (
        <CompletionCelebration
          character={character}
          totalKm={progress.totalKm}
          unit={unit}
          overshoot={progress.isOvershoot}
          onDismiss={() => setCelebrationDismissed(true)}
          onShare={() => setShareOpen(true)}
        />
      ) : null}
      <ShareCardModal
        visible={shareOpen}
        character={character}
        progress={progress}
        unit={unit}
        dateISO={new Date().toISOString()}
        onClose={() => setShareOpen(false)}
      />
    </AppBackground>
  );
}

/** Permission / availability / completion notices shown atop the timeline. */
function StatusBanners() {
  const { health, progress, distanceError } = useJourney();

  if (health.availability === 'unsupported') {
    return (
      <Banner
        tone="alert"
        icon="alert"
        title="Health Connect unavailable"
        message="This device can't run Health Connect, so walking can't be tracked automatically."
      />
    );
  }
  if (health.availability === 'not_installed') {
    return (
      <Banner
        tone="alert"
        icon="alert"
        title="Health Connect required"
        message="Install or update Health Connect to let the app read your walking distance."
        actionLabel="Open Health Connect"
        onAction={health.openSettings}
      />
    );
  }
  if (health.availability === 'available' && !health.granted && !health.checking) {
    return (
      <Banner
        icon="info"
        title="Grant distance access"
        message="Allow the app to read your distance from Health Connect. You can grant it here or in Settings."
        actionLabel="Grant access"
        onAction={() => health.request()}
      />
    );
  }
  if (progress.isComplete) {
    return (
      <Banner
        icon="info"
        title="The Ring is destroyed"
        message={
          progress.isOvershoot
            ? 'You have walked beyond Mount Doom itself. The quest is fulfilled.'
            : 'Frodo and Sam reached the Sammath Naur. The quest is fulfilled.'
        }
      />
    );
  }
  if (distanceError) {
    return (
      <Banner
        tone="alert"
        icon="alert"
        title="Couldn't read distance"
        message="Showing your last known progress. Reopen the app to retry."
      />
    );
  }
  return null;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { flex: 1 },
  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  footerRule: { width: 40, height: 1 },
});
