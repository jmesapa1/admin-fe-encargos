import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import { HttpClient } from '@angular/common/http';

import {
  firstValueFrom,
  timeout
} from 'rxjs';

import { AuthService } from './auth.service';
import { environment } from 'src/environments/environment';

interface MeResponse {
  success: boolean;
  user: {
    uid: string;
  };
}

export const authGuard: CanActivateFn = async () => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const http = inject(HttpClient);

  const login = router.createUrlTree(['/auth/signin']);

  try {

    await authService.esperarSesion();

    const usuario = authService.usuarioActual;

    if (!usuario) {
      return login;
    }

    const respuesta = await firstValueFrom(
      http.get<MeResponse>(
        `${environment.apiBaseUrl}/me`
      ).pipe(
        timeout(10000)
      )
    );

    if (
      respuesta.success === true &&
      respuesta.user?.uid === usuario.uid
    ) {
      return true;
    }

    return login;

  } catch {

    return login;

  }
};
