import type {
  PedidoHttp,
  CompraHttp
} from 'src/app/core/models/http/http.model';

import type {
  PedidoFila,
  EstadoRelacionCompra
} from '../models/pedido-fila.model';

import {
  calcularPedidosPorEntregar
} from '../utils/pedidos-por-entregar.util';

/**
 * Prepara los pedidos para su visualizacion.
 * No modifica las entidades originales.
 */
export function construirPedidosFila(
  pedidos: readonly PedidoHttp[],
  compras: readonly CompraHttp[]
): PedidoFila[] {

  const comprasPorId = new Map<string, CompraHttp>(
    compras.map(compra => [
      compra.alegraId,
      compra
    ])
  );

  const pendientesPorCliente =
    calcularPedidosPorEntregar(pedidos);

  return pedidos.map(pedido => {

    const clienteId = pedido.factura.clienteId?.trim();

    const compra = pedido.compraId
      ? comprasPorId.get(pedido.compraId) ?? null
      : null;

    const estadoRelacionCompra: EstadoRelacionCompra =
      !pedido.compraId
        ? 'SIN_ASOCIAR'
        : compra
          ? 'ASOCIADA'
          : 'NO_CARGADA';

    return {

      id: pedido.alegraId,

      clienteId: pedido.factura.clienteId,
      clienteNombre: pedido.factura.clienteNombre,

      totalPedidosPorEntregar: clienteId
        ? pendientesPorCliente.get(clienteId) ?? 0
        : null,

      producto: pedido.factura.productoNombre,
      fecha: pedido.factura.fecha,

      valorVenta: pedido.factura.total,
      totalPagado: pedido.factura.totalPagado,
      saldoVenta: pedido.factura.saldo,

      compraId: pedido.compraId,

      proveedorId: compra?.factura.proveedorId ?? null,
      proveedorNombre: compra?.factura.proveedorNombre ?? null,

      valorCompra: compra?.factura.total ?? null,
      saldoCompra: compra?.factura.saldo ?? null,

      consolidadoId: compra?.consolidadoId ?? null,

      estadoFinanciero: pedido.factura.estado,

      estadoSeguimiento: pedido.seguimiento.estado,

      estadoAdquisicion: compra?.estadoAdquisicion ?? null,

      estadoRelacionCompra,

      pedido,
      compra

    };

  });

}
