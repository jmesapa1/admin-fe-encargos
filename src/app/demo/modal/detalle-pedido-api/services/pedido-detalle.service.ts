import { Injectable, inject } from '@angular/core';

import {
  Observable,
  of,
  map,
  switchMap,
  catchError,
  throwError
} from 'rxjs';

import {
  HttpErrorResponse
} from '@angular/common/http';

import {
  PedidosApiService
} from 'src/app/services/pedidos/pedidos-api.service';

import {
  ComprasApiService
} from 'src/app/services/compras/compras-api.service';

import type {
  PedidoDetalle
} from '../models/pedido-detalle.model';

@Injectable({
  providedIn: 'root'
})
export class PedidoDetalleService {

  private readonly pedidosApi =
    inject(PedidosApiService);

  private readonly comprasApi =
    inject(ComprasApiService);

  obtenerDetalle(
    pedidoId: string
  ): Observable<PedidoDetalle> {

    const id = pedidoId.trim();

    if (!id) {
      return throwError(
        () => new Error('El ID del pedido es obligatorio.')
      );
    }

    return this.pedidosApi.obtenerPedido(id, true).pipe(

      switchMap(pedido => {

        if (!pedido.compraId) {

          return of<PedidoDetalle>({

            pedido,

            compra: null,

            estadoCompra: 'SIN_ASOCIAR',

            advertenciaCompra: null

          });

        }

        return this.comprasApi
          .obtenerCompra(pedido.compraId)
          .pipe(

            map((compra): PedidoDetalle => {

              if (
                compra.alegraId !== pedido.compraId ||
                compra.pedidoId !== pedido.alegraId
              ) {

                return {

                  pedido,

                  compra: null,

                  estadoCompra: 'NO_DISPONIBLE',

                  advertenciaCompra:
                    'La asociacion entre el pedido y la compra presenta inconsistencias.'

                };

              }

              return {

                pedido,

                compra,

                estadoCompra: 'DISPONIBLE',

                advertenciaCompra: null

              };

            }),

            catchError(error => {

              if (
                error instanceof HttpErrorResponse &&
                (error.status === 401 ||
                 error.status === 403)
              ) {
                return throwError(() => error);
              }

              const mensaje =
                error instanceof HttpErrorResponse &&
                error.status === 404
                  ? 'No se encontro la compra asociada.'
                  : 'No fue posible consultar la compra asociada.';

              return of<PedidoDetalle>({

                pedido,

                compra: null,

                estadoCompra: 'NO_DISPONIBLE',

                advertenciaCompra: mensaje

              });

            })

          );

      })

    );

  }

}
