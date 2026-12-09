import { Injectable, inject } from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  Observable,
  map
} from 'rxjs';

import {
  environment
} from 'src/environments/environment';

import type {
  EstadoSeguimientoHttp,
  EstadosSeguimientoHttpResponse
} from 'src/app/core/models/http/http.model';

import type {
  ColeccionSeguimiento,
  SeguimientoEventoHttp,
  HistorialSeguimientoHttpResponse
} from 'src/app/core/models/seguimiento/seguimiento-http.model';

@Injectable({
  providedIn: 'root'
})
export class SeguimientoApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/seguimiento`;

  obtenerEstados(): Observable<EstadoSeguimientoHttp[]> {

    return this.http
      .get<EstadosSeguimientoHttpResponse>(
        `${this.url}/estados`
      )
      .pipe(
        map(response => response.data)
      );

  }

  obtenerHistorial(
    coleccion: ColeccionSeguimiento,
    id: string,
    limit = 100
  ): Observable<SeguimientoEventoHttp[]> {

    return this.http
      .get<HistorialSeguimientoHttpResponse>(
        `${this.url}/${coleccion}/${encodeURIComponent(id)}/historial`,
        {
          params: {
            limit: String(limit)
          }
        }
      )
      .pipe(
        map(response => response.data)
      );

  }

}
