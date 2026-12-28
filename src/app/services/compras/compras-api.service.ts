import type {
  PagarCompraRequest,
  PagarCompraResult
} from 'src/app/core/models/compras/pagar-compra.model';

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  CompraHttp,
  CompraHttpResponse,
  ComprasHttpResponse
} from 'src/app/core/models/http/http.model';

@Injectable({
  providedIn: 'root'
})
export class ComprasApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/compras`;

  obtenerCompras(): Observable<CompraHttp[]> {

    return this.http
      .get<ComprasHttpResponse>(this.url, {
        params: {
          limit: '500'
        }
      })
      .pipe(
        map(response => response.data.filter(({ factura }) => {
          const productoId = String(factura?.productoId ?? '').trim();
          const nombre = String(factura?.productoNombre ?? '').trim().toUpperCase();
          const esPrestamo = productoId === '1055' ||
            (!productoId && (nombre === 'PRESTAMO' || nombre === 'PRÉSTAMO'));
          return !esPrestamo;
        }))
      );
  }

  obtenerCompra(id: string): Observable<CompraHttp> {

    return this.http
      .get<CompraHttpResponse>(
        `${this.url}/${encodeURIComponent(id)}`
      )
      .pipe(
        map(response => response.data)
      );
  }

  reabrirCompra(id: string, pedidoId: string) {
    return this.http.post<{ success: boolean }>(
      `${this.url}/${encodeURIComponent(id)}/reabrir`,
      { pedidoId }
    );
  }

  pagarCompra(
    id: string,
    solicitud: PagarCompraRequest
  ): Observable<PagarCompraResult> {

    return this.http
      .post<{
        success: boolean;
        data: PagarCompraResult;
      }>(
        `${this.url}/${encodeURIComponent(id)}/pagar`,
        solicitud
      )
      .pipe(
        map(response => response.data)
      );
  }

}
