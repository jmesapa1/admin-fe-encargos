import type {
  PedidoHttp
} from 'src/app/core/models/http/http.model';

export function esPedidoPorEntregar(
  pedido: PedidoHttp
): boolean {
  return (
    pedido.seguimiento.estado !== 'ENTREGADO_CLIENTE' &&
    pedido.seguimiento.estado !== 'CANCELADO' &&
    pedido.factura.estado !== 'void'
  );
}

export function obtenerPedidosPorEntregarCliente(
  pedidos: readonly PedidoHttp[],
  clienteId: string | null | undefined
): PedidoHttp[] {

  const id = clienteId?.trim();

  if (!id) {
    return [];
  }

  return pedidos.filter(pedido =>
    pedido.factura.clienteId?.trim() === id &&
    esPedidoPorEntregar(pedido)
  );
}

export function calcularPedidosPorEntregar(
  pedidos: readonly PedidoHttp[]
): Map<string, number> {

  const resultado = new Map<string, number>();

  for (const pedido of pedidos) {

    const clienteId = pedido.factura.clienteId?.trim();

    if (!clienteId || !esPedidoPorEntregar(pedido)) {
      continue;
    }

    resultado.set(
      clienteId,
      (resultado.get(clienteId) ?? 0) + 1
    );
  }

  return resultado;
}
