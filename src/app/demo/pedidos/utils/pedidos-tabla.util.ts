import type {
  PedidoFila
} from '../models/pedido-fila.model';

import type {
  PedidosFiltros,
  PedidosResultadoTabla
} from '../models/pedidos-filtros.model';

import {
  filtrarPedidos
} from './pedidos-filtros.util';

import {
  ordenarPedidos
} from './pedidos-orden.util';

import {
  paginarPedidos
} from './pedidos-paginacion.util';

export function procesarTablaPedidos(
  filas: readonly PedidoFila[],
  filtros: PedidosFiltros
): PedidosResultadoTabla {

  const filtradas = filtrarPedidos(
    filas,
    filtros
  );

  const ordenadas = ordenarPedidos(
    filtradas,
    filtros
  );

  return paginarPedidos(
    ordenadas,
    filtros
  );

}
