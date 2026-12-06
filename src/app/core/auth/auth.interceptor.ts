import { Injectable, inject } from '@angular/core';

import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';

import {
  Observable,
  defer,
  switchMap
} from 'rxjs';

import { environment } from 'src/environments/environment';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private readonly authService = inject(AuthService);

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {

    if (!this.esSolicitudBackend(request.url)) {
      return next.handle(request);
    }

    return defer(
      () => this.authService.obtenerToken()
    ).pipe(
      switchMap(token => {

        if (!token) {
          return next.handle(request);
        }

        const solicitudAutenticada = request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        });

        return next.handle(solicitudAutenticada);
      })
    );
  }

  private esSolicitudBackend(url: string): boolean {

    try {

      const backend = new URL(environment.apiBaseUrl);
      const destino = new URL(url);

      const rutaBase = backend.pathname.replace(/\/+$/, '');

      return destino.origin === backend.origin &&
        (
          destino.pathname === rutaBase ||
          destino.pathname.startsWith(`${rutaBase}/`)
        );

    } catch {
      return false;
    }
  }
}
