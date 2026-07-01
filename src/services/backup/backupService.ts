/**
 * Local backup/restore. Since the app has no account and Android auto-backup is
 * disabled (allowBackup="false"), exporting a JSON file is the real way to move a
 * journey to a new phone.
 *
 * Export writes the whole JourneyState to a temp file and opens the share sheet.
 * Import picks a file, reads it, and re-runs the storage `migrate()` so the same
 * validation/normalisation that guards on-disk data also guards imports.
 */
import { CachesDirectoryPath, writeFile, readFile } from '@dr.pogodin/react-native-fs';
import Share from 'react-native-share';
import {
  pick,
  keepLocalCopy,
  types,
  errorCodes,
  isErrorWithCode,
} from '@react-native-documents/picker';
import { migrate } from '../../storage/storageService';
import { JourneyState } from '../../storage/types';

const FILE_NAME = 'lotr-backup.json';

/** Serialise the state to a temp file and open the system share sheet. */
export async function exportState(state: JourneyState): Promise<void> {
  const path = `${CachesDirectoryPath}/${FILE_NAME}`;
  await writeFile(path, JSON.stringify(state, null, 2), 'utf8');
  await Share.open({
    url: `file://${path}`,
    type: 'application/json',
    filename: FILE_NAME,
    failOnCancel: false,
  });
}

/**
 * Let the user pick a backup file and parse it into a validated JourneyState.
 * Returns null if the user cancels; throws if the file isn't a valid backup.
 */
export async function importState(): Promise<JourneyState | null> {
  let picked;
  try {
    [picked] = await pick({ type: [types.allFiles] });
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) return null;
    throw e;
  }

  // Copy into app-owned cache so the URI is reliably readable on Android.
  const [copy] = await keepLocalCopy({
    files: [{ uri: picked.uri, fileName: picked.name ?? FILE_NAME }],
    destination: 'cachesDirectory',
  });
  if (copy.status !== 'success') {
    throw new Error('Could not read the selected file.');
  }

  const text = await readFile(copy.localUri, 'utf8');
  const parsed = JSON.parse(text);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('sessions' in parsed || 'settings' in parsed || 'schemaVersion' in parsed)
  ) {
    throw new Error('That file is not a Ring Journey backup.');
  }
  return migrate(parsed);
}
