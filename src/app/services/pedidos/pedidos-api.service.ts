import type {
  CrearCompraRequest,
  CrearCompraResult,
  CrearCompraHttpResponse
} from 'src/app/core/models/compras/crear-compra.model';

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  PedidoHttp,
  PedidoHttpResponse,
  PedidosHttpResponse,
  RegistrarAbonoHttpResponse
} from 'src/app/core/models/http/http.model';

import type {
  RegistrarAbonoRequest
} from 'src/app/core/models/pagos/pago-api.model';

@Injectable({
  providedIn: 'root'
})
export class PedidosApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/pedidos`;

  obtenerPedidos(): Observable<PedidoHttp[]> {

    return this.http
      .get<PedidosHttpResponse>(this.url, {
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

  obtenerPedido(id: string, incluirContacto = false): Observable<PedidoHttp> {

    return this.http
      .get<PedidoHttpResponse>(
        `${this.url}/${encodeURIComponent(id)}`,
        incluirContacto ? { params: { incluirContacto: '1' } } : {}
      )
      .pipe(
        map(response => response.data)
      );
  }


  actualizarContacto(
    id: string,
    contacto: { identificacion: string; celular: string; correo: string }
  ): Observable<{ success: boolean; message: string; pendiente?: boolean }> {
    return this.http.put<{ success: boolean; message: string; pendiente?: boolean }>(
      `${this.url}/${encodeURIComponent(id)}/contacto`,
      contacto
    );
  }

  /**
   * Registra un abono parcial o total.
   * No realizar reintentos automaticos de esta operacion.
   */
  registrarAbono(
    id: string,
    solicitud: RegistrarAbonoRequest
  ): Observable<RegistrarAbonoHttpResponse> {

    return this.http.post<RegistrarAbonoHttpResponse>(
      `${this.url}/${encodeURIComponent(id)}/pagar`,
      solicitud
    );

  }

  crearCompra(
    pedidoId: string,
    solicitud: CrearCompraRequest
  ): Observable<CrearCompraResult> {

    return this.http
      .post<CrearCompraHttpResponse>(
        `${this.url}/${encodeURIComponent(pedidoId)}/crear-compra`,
        solicitud
      )
      .pipe(
        map(respuesta => {

          const resultado = respuesta?.data;

          if (
            respuesta?.success !== true ||
            !resultado ||
            resultado.pedidoId !== pedidoId ||
            !resultado.compraId ||
            resultado.asociado !== true ||
            typeof resultado.simulado !== 'boolean'
          ) {
            throw new Error('La creacion requiere verificacion.');
          }

          return resultado;
        })
      );
  }

}
