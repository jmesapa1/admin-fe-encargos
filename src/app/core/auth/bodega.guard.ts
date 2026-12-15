import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const bodegaGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const login = router.createUrlTree(['/auth/signin']);

  try {
    await auth.esperarSesion();
    const usuario = auth.usuarioActual;
    if (!usuario) return login;

    const { claims } = await usuario.getIdTokenResult();
    return claims['bodega'] === true || claims['admin'] === true ? true : login;
  } catch {
    return login;
  }
};
