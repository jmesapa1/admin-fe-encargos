import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import {
  Observable,
  map,
  throwError,
  timeout
} from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  AsociacionCandidatos,
  AsociacionCandidatosHttpResponse
} from 'src/app/core/models/asociaciones/asociacion.model';

@Injectable({
  providedIn: 'root'
})
export class AsociacionesApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/asociaciones`;

  asociar(pedidoId: string, compraId: string): Observable<void> {
    return this.http
      .post<{ success: boolean; message?: string }>(
        `${this.url}/asociar`, { pedidoId, compraId }
      )
      .pipe(map(respuesta => {
        if (respuesta?.success !== true) {
          throw new Error(respuesta?.message || 'No fue posible guardar la asociación.');
        }
      }));
  }

  obtenerCandidatos(
    pedidoId: string
  ): Observable<AsociacionCandidatos> {

    const id = pedidoId?.trim();

    if (!id || !/^[0-9]+$/.test(id) || id.length > 100) {
      return throwError(() =>
        new Error('Identificador de pedido invalido.')
      );
    }

    return this.http
      .get<AsociacionCandidatosHttpResponse>(
        `${this.url}/candidatos/${encodeURIComponent(id)}`
      )
      .pipe(
        timeout(30000),

        map(respuesta => {

          if (
            respuesta?.success !== true ||
            !respuesta.data ||
            respuesta.data.pedidoId !== id ||
            !Array.isArray(respuesta.data.candidatos) ||
            respuesta.data.total !== respuesta.data.candidatos.length
          ) {
            throw new Error(
              'Respuesta de candidatos invalida.'
            );
          }

          return respuesta.data;

        })
      );
  }
}
