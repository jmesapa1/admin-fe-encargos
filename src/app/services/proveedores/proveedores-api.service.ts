import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Observable, map, timeout } from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  ProveedorHttp,
  ProveedoresHttpResponse
} from 'src/app/core/models/http/http.model';

@Injectable({
  providedIn: 'root'
})
export class ProveedoresApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/proveedores`;

  obtenerActivos(): Observable<ProveedorHttp[]> {

    return this.http
      .get<ProveedoresHttpResponse>(this.url, {
        params: {
          soloActivos: 'true'
        }
      })
      .pipe(
        timeout(30000),
        map(respuesta => {

          if (
            respuesta?.success !== true ||
            !Array.isArray(respuesta.data)
          ) {
            throw new Error('Respuesta de proveedores invalida.');
          }

          return respuesta.data
            .filter(proveedor => proveedor.activo === true)
            .sort((a, b) =>
              a.nombre.localeCompare(b.nombre, 'es')
            );

        })
      );
  }
}
