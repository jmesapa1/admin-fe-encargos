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
  Producto,
  ProductoHttpResponse
} from 'src/app/core/models/productos/producto.model';

@Injectable({
  providedIn: 'root'
})
export class ProductosApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/productos`;

  obtenerProducto(id: string): Observable<Producto> {

    const productoId = id?.trim();

    if (!productoId || !/^[1-9]\d*$/.test(productoId)) {
      return throwError(() =>
        new Error('Identificador de producto invalido.')
      );
    }

    return this.http.get<ProductoHttpResponse>(
      `${this.url}/${encodeURIComponent(productoId)}`
    ).pipe(

      timeout(30000),

      map(respuesta => {

        if (
          respuesta?.success !== true ||
          !respuesta.data ||
          respuesta.data.alegraId !== productoId ||
          !Array.isArray(respuesta.data.imagenes)
        ) {
          throw new Error(
            'Respuesta de producto invalida.'
          );
        }

        return respuesta.data;

      })
    );
  }
}
