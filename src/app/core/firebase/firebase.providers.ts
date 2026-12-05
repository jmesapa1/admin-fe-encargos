import {
  initializeApp,
  provideFirebaseApp
} from '@angular/fire/app';

import {
  getAuth,
  provideAuth,
  connectAuthEmulator
} from '@angular/fire/auth';

import {
  getFirestore,
  provideFirestore,
  connectFirestoreEmulator
} from '@angular/fire/firestore';

import { environment } from 'src/environments/environment';

function getEmulatorConfig() {
  if (environment.production) {
    if (
      environment.useEmulators ||
      environment.emulators !== null
    ) {
      throw new Error(
        'No se permiten emuladores en producción.'
      );
    }

    if (
      environment.firebaseConfig.projectId !==
      'admin-los-encargos-de-salomon'
    ) {
      throw new Error(
        'El proyecto Firebase productivo no es válido.'
      );
    }

    return null;
  }

  if (!environment.useEmulators) {
    throw new Error(
      'El entorno de desarrollo requiere emuladores.'
    );
  }

  if (
    environment.firebaseConfig.projectId !== 'demo-leds-local'
  ) {
    throw new Error(
      'El proyecto Firebase local no es válido.'
    );
  }

  const emulators = environment.emulators;

  if (!emulators) {
    throw new Error(
      'No existe configuración de emuladores.'
    );
  }

  if (
    emulators.host !== '127.0.0.1' ||
    emulators.authPort !== 9099 ||
    emulators.firestorePort !== 8080 ||
    emulators.functionsPort !== 5001
  ) {
    throw new Error(
      'La configuración de emuladores no es válida.'
    );
  }

  return emulators;
}

export function provideLedsFirebase() {
  const emulators = getEmulatorConfig();

  return [
    provideFirebaseApp(() =>
      initializeApp(environment.firebaseConfig)
    ),

    provideAuth(() => {
      const auth = getAuth();

      if (emulators) {
        connectAuthEmulator(
          auth,
          `http://${emulators.host}:${emulators.authPort}`
        );
      }

      return auth;
    }),

    provideFirestore(() => {
      const firestore = getFirestore();

      if (emulators) {
        connectFirestoreEmulator(
          firestore,
          emulators.host,
          emulators.firestorePort
        );
      }

      return firestore;
    })
  ];
}
