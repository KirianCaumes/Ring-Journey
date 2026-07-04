import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, SectionList, StatusBar, StyleSheet, View } from 'react-native';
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
import { useJourney } from '../hooks/JourneyProvider';
import { useNow } from '../hooks/useNow';
import { usePullToRefresh } from '../hooks/usePullToRefresh';
import { useTheme } from '../theme/useTheme';
import { shouldCelebrate } from '../progress/celebration';
import { formatRelativeTime } from '../utils/format';
import { isUnlocked } from '../data/characters';
import { MILEPOSTS, STAGES, Stage, Milepost } from '../data/mileposts';

interface SectionData {
  stage: Stage;
  data: Milepost[];
}

type TimelineScreenProps = NativeStackScreenProps<RootStackParamList, 'Timeline'>;

const SECTIONS: SectionData[] = STAGES.map(stage => ({
  stage,
  data: MILEPOSTS.filter(m => m.stage === stage.stage),
}));

// id -> position for auto-scroll
const LOCATION: Record<string, { sectionIndex: number; itemIndex: number }> = {};
SECTIONS.forEach((s, sectionIndex) =>
  s.data.forEach((m, itemIndex) => {
    LOCATION[m.id] = { sectionIndex, itemIndex };
  }),
);

export function TimelineScreen({ navigation }: TimelineScreenProps) {
  const { progress, playing, health, state, lastUpdatedAt, refreshDistance } = useJourney();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  // Pull-to-refresh: force a Health Connect re-read and re-check permission.
  const run = useCallback(
    () => Promise.all([refreshDistance(), health.refresh()]),
    [refreshDistance, health],
  );
  const { refreshing, onRefresh } = usePullToRefresh(run);

  // "Updated Xm ago" label, aged once a minute so it stays accurate while idle.
  const now = useNow();
  const lastUpdatedLabel = lastUpdatedAt == null ? null : formatRelativeTime(lastUpdatedAt, now);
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
  const prevId = useRef<string | null>(null);
  const didMount = useRef(false);

  const scrollToCurrent = useCallback(
    (animated: boolean) => {
      if (!currentId) return;
      const loc = LOCATION[currentId];
      if (!loc) return;
      try {
        listRef.current?.scrollToLocation({
          sectionIndex: loc.sectionIndex,
          itemIndex: loc.itemIndex,
          viewPosition: 0.4,
          animated,
        });
      } catch {
        /* handled by onScrollToIndexFailed */
      }
    },
    [currentId],
  );

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      prevId.current = currentId;
      return;
    }
    if (prevId.current === currentId) return;
    prevId.current = currentId;
    const t = setTimeout(() => scrollToCurrent(true), 350);
    return () => clearTimeout(t);
  }, [currentId, scrollToCurrent]);

  const renderItem = useCallback(
    ({ item, index, section }: { item: Milepost; index: number; section: SectionData }) => (
      <MilepostNode
        milepost={item}
        walkedKm={walkedKm}
        currentId={currentId}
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
        <StageHeader stage={stage} stagePct={stagePct} reached={walkedKm >= stage.offsetKm} />
      );
    },
    [walkedKm],
  );

  const header = (
    <View>
      <JourneyHeader
        progress={progress}
        unit={unit}
        playing={playing}
        started={started}
        lastUpdatedLabel={lastUpdatedLabel}
        onOpenSettings={() => navigation.navigate('Settings')}
        onShare={() => setShareOpen(true)}
      />
      <StatusBanners />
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
          extraData={`${walkedKm}|${currentId}|${unit}|${character}|${health.granted}`}
          initialNumToRender={20}
          windowSize={11}
          removeClippedSubviews
          style={{ backgroundColor: colors.bg }}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
          onScrollToIndexFailed={() => {
            setTimeout(() => scrollToCurrent(true), 400);
          }}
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
  content: { paddingBottom: 32 },
});
