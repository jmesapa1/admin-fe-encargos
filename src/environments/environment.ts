import packageInfo from '../../package.json';
import type { EnvironmentConfig } from './environment.model';

export const environment: EnvironmentConfig = {
  appVersion: packageInfo.version,

  production: false,
  useEmulators: true,

  // Compatibilidad temporal con servicios anteriores.
  apiUrl: 'http://127.0.0.1:5001/demo-leds-local/us-central1/app/',

  // Nuevo backend administrativo LEDS.
  apiBaseUrl: 'http://127.0.0.1:5001/demo-leds-local/us-central1/api/api',

  firebaseConfig: {
    apiKey: 'demo-local-key',
    authDomain: 'demo-leds-local.firebaseapp.com',
    projectId: 'demo-leds-local',
    storageBucket: 'demo-leds-local.appspot.com',
    messagingSenderId: '000000000000',
    appId: 'demo-local-app'
  },

  emulators: {
    host: '127.0.0.1',
    authPort: 9099,
    firestorePort: 8080,
    functionsPort: 5001,
  }
};
