import type {
  PedidoFila
} from '../models/pedido-fila.model';

import type {
  PedidosIndicadores
} from '../models/pedidos-indicadores.model';

export function calcularPedidosIndicadores(
  filas: readonly PedidoFila[]
): PedidosIndicadores {

  let pedidosSaldo = 0;

  let compraPendientesSaldo = 0;

  let saldoPedidosEntregados = 0;

  const comprasContabilizadas = new Set<string>();

  const comprasNoCargadas = new Set<string>();

  for (const fila of filas) {

    pedidosSaldo += fila.saldoVenta;

    if (
      fila.estadoSeguimiento === 'ENTREGADO_CLIENTE'
    ) {
      saldoPedidosEntregados += fila.saldoVenta;
    }

    if (
      fila.estadoRelacionCompra === 'ASOCIADA' &&
      fila.compraId !== null &&
      fila.saldoCompra !== null &&
      !comprasContabilizadas.has(fila.compraId)
    ) {

      compraPendientesSaldo += fila.saldoCompra;

      comprasContabilizadas.add(fila.compraId);

    }

    if (
      fila.compraId !== null &&
      (
        fila.estadoRelacionCompra === 'NO_CARGADA' ||
        fila.saldoCompra === null
      )
    ) {

      comprasNoCargadas.add(fila.compraId);

    }

  }

  for (const compraId of comprasContabilizadas) {
    comprasNoCargadas.delete(compraId);
  }

  return {

    cantidadDePedidos: filas.length,

    pedidosSaldo,

    compraPendientesSaldo,

    saldoPedidosEntregados,

    comprasNoCargadas: comprasNoCargadas.size,

    saldoComprasCompleto:
      comprasNoCargadas.size === 0

  };

}
