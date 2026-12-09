import { Injectable, inject } from '@angular/core';

import {
  Observable,
  forkJoin,
  of,
  map,
  catchError,
  timeout
} from 'rxjs';

import {
  SeguimientoApiService
} from 'src/app/services/seguimiento/seguimiento-api.service';

import {
  ConsolidadosApiService
} from 'src/app/services/consolidados/consolidados-api.service';

import type {
  PedidoDetalle
} from '../models/pedido-detalle.model';

import type {
  ConsultaLogistica,
  PedidoDetalleLogistica
} from '../models/pedido-detalle-logistica.model';

import type {
  SeguimientoEventoHttp
} from 'src/app/core/models/seguimiento/seguimiento-http.model';

import type {
  ConsolidadoHttp
} from 'src/app/core/models/consolidados/consolidado-http.model';

@Injectable({
  providedIn: 'root'
})
export class PedidoDetalleLogisticaService {

  private readonly seguimientoApi =
    inject(SeguimientoApiService);

  private readonly consolidadosApi =
    inject(ConsolidadosApiService);

  private consultar<T>(
    consulta: Observable<T>,
    advertencia: string
  ): Observable<ConsultaLogistica<T>> {

    return consulta.pipe(

      timeout(15000),

      map((data): ConsultaLogistica<T> => ({
        estado: 'DISPONIBLE',
        data,
        advertencia: null
      })),

      catchError(() =>
        of<ConsultaLogistica<T>>({
          estado: 'ERROR',
          data: null,
          advertencia
        })
      )

    );

  }

  private noAplica<T>():
    Observable<ConsultaLogistica<T>> {

    return of({
      estado: 'NO_APLICA',
      data: null,
      advertencia: null
    });

  }

  private noDisponible<T>(
    advertencia: string
  ): Observable<ConsultaLogistica<T>> {

    return of({
      estado: 'ERROR',
      data: null,
      advertencia
    });

  }

  obtenerLogistica(
    detalle: PedidoDetalle
  ): Observable<PedidoDetalleLogistica> {

    const pedido = detalle.pedido;
    const compra = detalle.compra;

    const compraNoDisponible =
      !!pedido.compraId && !compra;

    const estados = this.consultar(
      this.seguimientoApi.obtenerEstados(),
      'No fue posible consultar los estados logisticos.'
    );

    const historialPedido = this.consultar(
      this.seguimientoApi.obtenerHistorial(
        'pedidos',
        pedido.alegraId
      ),
      'No fue posible consultar el historial del pedido.'
    );

    const historialCompra = compra

      ? this.consultar(
          this.seguimientoApi.obtenerHistorial(
            'compras',
            compra.alegraId
          ),
          'No fue posible consultar el historial de compra.'
        )

      : compraNoDisponible

        ? this.noDisponible<SeguimientoEventoHttp[]>(
            'La compra asociada no esta disponible.'
          )

        : this.noAplica<SeguimientoEventoHttp[]>();

    const consolidado = compra?.consolidadoId

      ? this.consultar(
          this.consolidadosApi.obtenerConsolidado(
            compra.consolidadoId
          ),
          'No fue posible consultar el consolidado.'
        )

      : compraNoDisponible

        ? this.noDisponible<ConsolidadoHttp>(
            'No se pudo determinar el consolidado de la compra.'
          )

        : this.noAplica<ConsolidadoHttp>();

    return forkJoin({
      estados,
      historialPedido,
      historialCompra,
      consolidado
    });

  }

}
