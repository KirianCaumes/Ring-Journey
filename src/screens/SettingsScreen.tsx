import React, { useMemo } from 'react';
import { Alert, Linking, Pressable, ScrollView, StatusBar, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { AppBackground } from '../components/common/AppBackground';
import { ThemedText } from '../components/common/ThemedText';
import { Glyph } from '../components/common/Glyph';
import { CharacterSprite, CHARACTER_NAMES } from '../components/common/CharacterSprite';
import { useJourney } from '../hooks/JourneyProvider';
import { useTheme } from '../theme/useTheme';
import { Palette } from '../theme/palette';
import { journeyStart } from '../storage/sessions';
import { ThemeMode } from '../storage/types';
import { CHARACTER_ORDER, isUnlocked, unlockLabel } from '../data/characters';
import { exportState, importState } from '../services/backup/backupService';
import { spacing, radii } from '../theme/spacing';
import { formatDistance } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

const HEALTH_CONNECT_HELP_URL =
  'https://support.google.com/googlehealth/answer/14506680?hl=en';

const availabilityLabel: Record<string, string> = {
  available: 'Connected',
  not_installed: 'Not installed / update needed',
  unsupported: 'Unsupported on this device',
};

export function SettingsScreen({ navigation }: Props) {
  const { state, actions, health, notifications, walkedKm, playing } = useJourney();
  const { colors, scheme, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (!state) return null;
  const { settings } = state;
  const began = journeyStart(state);

  const onToggleBackground = async (value: boolean) => {
    actions.setBackgroundSync(value);
    if (value && health.availability === 'available') {
      await health.request(true); // never throws (guarded); grants background read
    }
  };

  const onToggleMilestones = async (value: boolean) => {
    actions.setMilestoneNotifications(value);
    if (value) await notifications.requestPermission(); // prompt for POST_NOTIFICATIONS
  };

  const onExport = async () => {
    try {
      await exportState(state);
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : String(e));
    }
  };

  const onImport = () => {
    Alert.alert(
      'Import a journey?',
      'This replaces your current progress and settings with the contents of the file. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Choose file',
          style: 'destructive',
          onPress: async () => {
            try {
              const imported = await importState();
              if (imported) actions.replaceAll(imported);
            } catch (e) {
              Alert.alert('Import failed', e instanceof Error ? e.message : String(e));
            }
          },
        },
      ],
    );
  };

  const onReset = () => {
    Alert.alert(
      'Reset the journey?',
      'Your progress returns to Bag End. Press Play afterwards to begin again. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => actions.reset() },
      ],
    );
  };

  return (
    <AppBackground>
      <StatusBar
        backgroundColor={colors.headerBg}
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.headerBg }]} edges={['top']}>
        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.back}>
            <Glyph name="chevron-left" size={26} color={colors.text} />
          </Pressable>
          <ThemedText variant="display" tone="ink">
            Settings
          </ThemedText>
        </View>

        <ScrollView
          style={{ backgroundColor: colors.bg }}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
          {/* Journey (play/pause) */}
          <View style={styles.card}>
            <RowLabel
              title="Journey"
              subtitle="Press Play to begin — the app counts your walking from now onward. Pause any time; paused time doesn't advance your journey."
            />
            <View style={styles.journeyRow}>
              <Pressable
                onPress={actions.toggle}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.playBtn,
                  { backgroundColor: pressed ? colors.accentDeep : colors.accent },
                ]}>
                <Glyph name={playing ? 'pause' : 'play'} size={20} color={colors.onAccent} />
                <ThemedText variant="h2" tone="onAccent" style={styles.playLabel}>
                  {playing ? 'Pause' : began ? 'Resume' : 'Play'}
                </ThemedText>
              </Pressable>
              <View style={styles.journeyStatus}>
                <ThemedText variant="caption" tone={playing ? 'accent' : 'inkSoft'}>
                  {!began ? 'Not started' : playing ? 'Walking' : 'Paused'}
                </ThemedText>
                {began ? (
                  <ThemedText variant="tiny" tone="inkSoft">
                    {`Began ${formatDate(began)}`}
                  </ThemedText>
                ) : null}
              </View>
            </View>
          </View>

          {/* Character */}
          <View style={styles.card}>
            <RowLabel title="Character" subtitle="Who walks the road on your timeline" />
            <View style={styles.charRow}>
              {CHARACTER_ORDER.map(id => {
                const unlocked = isUnlocked(id, walkedKm);
                const active = settings.character === id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    accessibilityLabel={CHARACTER_NAMES[id]}
                    accessibilityState={{ selected: active, disabled: !unlocked }}
                    onPress={() =>
                      unlocked
                        ? actions.setCharacter(id)
                        : Alert.alert(CHARACTER_NAMES[id], unlockLabel(id))
                    }
                    style={[
                      styles.charTile,
                      active && { borderColor: colors.accent, backgroundColor: colors.surfaceAlt },
                    ]}>
                    <View style={!unlocked && styles.locked}>
                      <CharacterSprite character={id} size={40} />
                    </View>
                    <View style={styles.charNameRow}>
                      {!unlocked ? (
                        <Glyph name="lock" size={11} color={colors.textFaint} />
                      ) : null}
                      <ThemedText
                        variant="tiny"
                        tone={active ? 'accent' : unlocked ? 'inkSoft' : 'inkFaint'}>
                        {CHARACTER_NAMES[id]}
                      </ThemedText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Theme */}
          <View style={styles.card}>
            <RowLabel title="Theme" />
            <View style={styles.segment}>
              {THEME_OPTIONS.map(opt => {
                const active = mode === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setMode(opt.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.segmentBtn, active && { backgroundColor: colors.accent }]}>
                    <ThemedText variant="caption" tone={active ? 'onAccent' : 'inkSoft'}>
                      {opt.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Distance unit */}
          <View style={styles.card}>
            <RowLabel title="Distance unit" />
            <View style={styles.segment}>
              {(['km', 'mi'] as const).map(u => {
                const active = settings.unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => actions.setUnit(u)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.segmentBtn, active && { backgroundColor: colors.accent }]}>
                    <ThemedText variant="caption" tone={active ? 'onAccent' : 'inkSoft'}>
                      {u}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Milestone notifications */}
          <View style={styles.card}>
            <View style={styles.switchRow}>
              <RowLabel
                title="Milestone notifications"
                subtitle="Get a notification when you reach a landmark on the road"
              />
              <Switch
                value={settings.milestoneNotificationsEnabled}
                onValueChange={onToggleMilestones}
                trackColor={{ true: colors.accentSoft, false: colors.surfaceAlt }}
                thumbColor={settings.milestoneNotificationsEnabled ? colors.accent : colors.surface}
              />
            </View>
          </View>

          {/* Background sync */}
          <View style={styles.card}>
            <View style={styles.switchRow}>
              <RowLabel
                title="Background sync"
                subtitle="Check distance and send milestone alerts even while the app is closed"
              />
              <Switch
                value={settings.backgroundSyncEnabled}
                onValueChange={onToggleBackground}
                trackColor={{ true: colors.accentSoft, false: colors.surfaceAlt }}
                thumbColor={settings.backgroundSyncEnabled ? colors.accent : colors.surface}
              />
            </View>
            {settings.backgroundSyncEnabled ? (
              <>
                <ThemedText variant="caption" tone="inkSoft" style={styles.hcHint}>
                  {'Checks run roughly every 30 min. Some phones (e.g. OPPO/ColorOS) ' +
                    'throttle background apps, so alerts may be delayed. If they don’t ' +
                    'arrive while the app is closed, allow Ring Journey to auto-start and ' +
                    'turn off battery optimization for it.'}
                </ThemedText>
                <Pressable onPress={() => Linking.openSettings().catch(() => {})} hitSlop={8}>
                  <ThemedText variant="caption" tone="accent" style={styles.hcLink}>
                    Open app settings →
                  </ThemedText>
                </Pressable>
              </>
            ) : null}
          </View>

          {/* Health Connect */}
          <View style={styles.card}>
            <RowLabel
              title="Health Connect"
              subtitle={availabilityLabel[health.availability ?? ''] ?? 'Checking…'}
            />
            <View style={styles.hcRow}>
              <ThemedText variant="caption" tone={health.granted ? 'accent' : 'inkSoft'}>
                {health.granted ? 'Distance access granted' : 'Distance access not granted'}
              </ThemedText>
              <Pressable
                onPress={() =>
                  health.availability === 'available'
                    ? health.request()
                    : health.openSettings()
                }
                style={({ pressed }) => [styles.pill, pressed && { backgroundColor: colors.surfaceAlt }]}>
                <ThemedText variant="caption" tone="ink">
                  {health.availability === 'available' ? 'Grant access' : 'Open Health Connect'}
                </ThemedText>
              </Pressable>
            </View>
            <ThemedText variant="caption" tone="inkSoft" style={styles.hcHint}>
              {'Distance is read from Health Connect. If it stays at 0 km, set up your activity ' +
                'app (e.g. Google Health) to write steps & distance into Health Connect:'}
            </ThemedText>
            <Pressable onPress={() => Linking.openURL(HEALTH_CONNECT_HELP_URL).catch(() => {})} hitSlop={8}>
              <ThemedText variant="caption" tone="accent" style={styles.hcLink}>
                How to use Health Connect with Google Health →
              </ThemedText>
            </Pressable>
          </View>

          {/* Backup */}
          <View style={styles.card}>
            <RowLabel
              title="Backup"
              subtitle="Export your journey to a file, or import one on a new phone. All data stays on your device."
            />
            <View style={styles.backupRow}>
              <Pressable
                onPress={onExport}
                style={({ pressed }) => [styles.pill, pressed && { backgroundColor: colors.surfaceAlt }]}>
                <ThemedText variant="caption" tone="ink">
                  Export
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={onImport}
                style={({ pressed }) => [styles.pill, pressed && { backgroundColor: colors.surfaceAlt }]}>
                <ThemedText variant="caption" tone="ink">
                  Import
                </ThemedText>
              </Pressable>
            </View>
          </View>

          {/* Reset */}
          <View style={styles.card}>
            <RowLabel title="Reset journey" subtitle="Return to Bag End and start over" />
            <Pressable
              onPress={onReset}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.pill,
                { borderColor: colors.danger },
                pressed && { backgroundColor: colors.surfaceAlt },
              ]}>
              <ThemedText variant="caption" tone="danger">
                Reset
              </ThemedText>
            </Pressable>
          </View>

          {/* Info */}
          <View style={styles.info}>
            <ThemedText variant="caption" tone="inkSoft">
              {`Distance walked: ${formatDistance(walkedKm, settings.unit, 2)}`}
            </ThemedText>
            <ThemedText variant="tiny" tone="inkSoft" style={styles.version}>
              Ring Journey · all data stored on this device
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

function RowLabel({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={labelStyles.wrap}>
      <ThemedText variant="h2" tone="ink">
        {title}
      </ThemedText>
      {subtitle ? (
        <ThemedText variant="caption" tone="inkSoft" style={labelStyles.subtitle}>
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const labelStyles = StyleSheet.create({
  wrap: { flexShrink: 1 },
  subtitle: { marginTop: 2, lineHeight: 17 },
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    safe: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.bg,
    },
    back: { marginRight: spacing.sm, padding: spacing.xs },
    content: { padding: spacing.lg, paddingBottom: spacing.xxl },
    card: {
      backgroundColor: c.surface,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: c.hairline,
      padding: spacing.lg,
      marginBottom: spacing.md,
    },
    journeyRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
    playBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
    },
    playLabel: { marginLeft: spacing.sm },
    journeyStatus: { marginLeft: spacing.lg, flex: 1 },
    charRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: spacing.md,
      gap: spacing.sm,
    },
    charTile: {
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.xs,
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: c.hairline,
      width: '22%',
    },
    locked: { opacity: 0.35 },
    charNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: spacing.xs,
      gap: 2,
    },
    backupRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
    segment: {
      flexDirection: 'row',
      marginTop: spacing.md,
      borderRadius: radii.sm,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.hairline,
      alignSelf: 'flex-start',
    },
    segmentBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    pill: {
      alignSelf: 'flex-start',
      marginTop: spacing.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: c.hairline,
      backgroundColor: c.surface,
    },
    hcRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      marginTop: spacing.sm,
    },
    hcHint: { marginTop: spacing.md, lineHeight: 17 },
    hcLink: { marginTop: spacing.sm },
    info: { marginTop: spacing.sm, paddingHorizontal: spacing.xs },
    version: { marginTop: spacing.sm },
  });
