/**
 * @format
 */

import { AppRegistry } from 'react-native';
import BackgroundFetch from 'react-native-background-fetch';
import App from './App';
import { name as appName } from './app.json';
import { headlessBackgroundSync } from './src/services/backgroundSync/backgroundFetch';

AppRegistry.registerComponent(appName, () => App);

// Runs periodic sync (distance read + milestone notifications) while the app is
// terminated. Scheduling itself is toggled by the "Background sync" setting.
BackgroundFetch.registerHeadlessTask(headlessBackgroundSync);
