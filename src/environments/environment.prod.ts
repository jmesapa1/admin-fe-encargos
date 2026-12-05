import packageInfo from '../../package.json';
import type { EnvironmentConfig } from './environment.model';

export const environment: EnvironmentConfig = {
  appVersion: packageInfo.version,

  production: true,
  useEmulators: false,

  // Servicios antiguos deshabilitados temporalmente.
  apiUrl: 'https://legacy-api-disabled.invalid/',

  // Nuevo backend administrativo LEDS.
  apiBaseUrl: 'https://us-central1-admin-los-encargos-de-salomon.cloudfunctions.net/api/api',

  firebaseConfig: {
    apiKey: "AIzaSyBriYNFumbKTQ7NBd3Wn5QhgUoubwL8ON8",
    authDomain: "admin-los-encargos-de-salomon.firebaseapp.com",
    projectId: "admin-los-encargos-de-salomon",
    storageBucket: "admin-los-encargos-de-salomon.firebasestorage.app",
    messagingSenderId: "236994263122",
    appId: "1:236994263122:web:322acddd0168a6a7fc878b"
  },

  emulators: null
};
