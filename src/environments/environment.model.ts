import type { FirebaseOptions } from 'firebase/app';

export interface EmulatorConfig {
  host: string;
  authPort: number;
  firestorePort: number;
  functionsPort: number;
}

export interface EnvironmentConfig {
  appVersion: string;
  production: boolean;
  useEmulators: boolean;
  apiUrl: string;
  apiBaseUrl: string;
  firebaseConfig: FirebaseOptions;
  emulators: EmulatorConfig | null;
}
