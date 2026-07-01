const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // Always transform fresh. Metro's persistent cache repeatedly served a stale
  // transform of the data module during release builds, silently shipping the
  // old bundle. Correctness over a little build speed for this project.
  resetCache: true,
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
