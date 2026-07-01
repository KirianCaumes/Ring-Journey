/**
 * Modal that previews the progress card and shares it as a PNG. The card is
 * wrapped in a ViewShot; on "Share image" it's captured to a temp file and handed
 * to the system share sheet. Everything stays on-device (just an image export).
 */
import React, { useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import ViewShot, { captureRef, ViewShotRef } from 'react-native-view-shot';
import Share from 'react-native-share';
import { ProgressCard } from './ProgressCard';
import { ThemedText } from '../common/ThemedText';
import { useTheme } from '../../theme/useTheme';
import { Palette } from '../../theme/palette';
import { spacing, radii } from '../../theme/spacing';
import { ProgressResult } from '../../progress/progressEngine';
import { CharacterId, DistanceUnit } from '../../storage/types';

export interface ShareCardModalProps {
  visible: boolean;
  character: CharacterId;
  progress: ProgressResult;
  unit: DistanceUnit;
  dateISO: string;
  onClose: () => void;
}

export function ShareCardModal({
  visible,
  character,
  progress,
  unit,
  dateISO,
  onClose,
}: ShareCardModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const shotRef = useRef<ViewShotRef>(null);
  const [busy, setBusy] = useState(false);

  const onShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureRef(shotRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      await Share.open({
        url: uri.startsWith('file://') ? uri : `file://${uri}`,
        type: 'image/png',
        failOnCancel: false,
      });
    } catch {
      // User cancelled or capture failed — keep the preview open.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ViewShot ref={shotRef}>
          <ProgressCard character={character} progress={progress} unit={unit} dateISO={dateISO} />
        </ViewShot>

        <View style={styles.actions}>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.btn, styles.secondary, pressed && { opacity: 0.7 }]}>
            <ThemedText variant="h2" tone="ink">
              Close
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={onShare}
            disabled={busy}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: pressed ? colors.accentDeep : colors.accent },
            ]}>
            <ThemedText variant="h2" tone="onAccent">
              {busy ? 'Sharing…' : 'Share image'}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    actions: {
      flexDirection: 'row',
      marginTop: spacing.lg,
      gap: spacing.md,
    },
    btn: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: radii.pill,
    },
    secondary: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.hairline,
    },
  });
