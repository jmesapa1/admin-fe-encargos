import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import {
  PedidosApiService
} from 'src/app/services/pedidos/pedidos-api.service';

import {
  ComprasApiService
} from 'src/app/services/compras/compras-api.service';

import type {
  PedidoHttp,
  CompraHttp
} from 'src/app/core/models/http/http.model';

import type {
  PedidoFila
} from '../models/pedido-fila.model';

import {
  construirPedidosFila
} from '../mappers/pedido-fila.mapper';

export interface PedidosMonitorData {
  pedidos: PedidoHttp[];
  compras: CompraHttp[];
  filas: PedidoFila[];
}

@Injectable({
  providedIn: 'root'
})
export class PedidosMonitorService {

  private readonly pedidosApi =
    inject(PedidosApiService);

  private readonly comprasApi =
    inject(ComprasApiService);

  cargarMonitor(): Observable<PedidosMonitorData> {

    return forkJoin({
      pedidos: this.pedidosApi.obtenerPedidos(),
      compras: this.comprasApi.obtenerCompras()
    }).pipe(
      map(({ pedidos, compras }) => ({
        pedidos,
        compras,
        filas: construirPedidosFila(pedidos, compras)
      }))
    );

  }
}
