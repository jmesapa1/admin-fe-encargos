import { Injectable, inject } from '@angular/core';

import { Auth } from '@angular/fire/auth';

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  UserCredential
} from 'firebase/auth';

import { Observable, shareReplay } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly auth = inject(Auth);

  readonly usuario$ = new Observable<User | null>(
    subscriber => {
      const unsubscribe = onAuthStateChanged(
        this.auth,
        usuario => subscriber.next(usuario),
        error => subscriber.error(error)
      );

      return unsubscribe;
    }
  ).pipe(
    shareReplay({
      bufferSize: 1,
      refCount: true
    })
  );

  get usuarioActual(): User | null {
    return this.auth.currentUser;
  }

  async iniciarSesion(
    email: string,
    password: string
  ): Promise<UserCredential> {
    return signInWithEmailAndPassword(
      this.auth,
      email.trim(),
      password
    );
  }

  async esperarSesion(): Promise<void> {
    await this.auth.authStateReady();
  }

  async obtenerToken(
    forzarActualizacion = false
  ): Promise<string | null> {

    await this.esperarSesion();

    const usuario = this.auth.currentUser;

    if (!usuario) {
      return null;
    }

    return usuario.getIdToken(
      forzarActualizacion
    );
  }

  async cerrarSesion(): Promise<void> {
    await signOut(this.auth);
  }
}
