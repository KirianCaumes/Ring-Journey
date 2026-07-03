/** AsyncStorage keys. One blob holds the whole JourneyState (tiny data). */
export const STORAGE_KEYS = {
  journeyState: '@lotr/journeyState/v1',
  // Last known walked distance (km), shown instantly on open before a fresh read.
  cachedKm: '@lotr/cachedKm/v1',
} as const;
