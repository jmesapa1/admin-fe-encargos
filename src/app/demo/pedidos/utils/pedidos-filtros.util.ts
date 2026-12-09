import type {
  PedidoFila
} from '../models/pedido-fila.model';

import type {
  FiltroEstadoPedido,
  PedidosFiltros
} from '../models/pedidos-filtros.model';

export function normalizarTextoPedido(
  valor: string | null | undefined
): string {

  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

}

export function coincideBusquedaPedido(
  fila: PedidoFila,
  busqueda: string
): boolean {

  const consulta = normalizarTextoPedido(busqueda);

  if (!consulta) {
    return true;
  }

  const texto = normalizarTextoPedido(
    [
      fila.id,
      fila.clienteNombre,
      fila.producto
    ].join(' ')
  );

  const palabras = consulta.split(' ');

  return palabras.every(
    palabra => texto.includes(palabra)
  );

}

export function coincideEstadoPedido(
  fila: PedidoFila,
  estado: FiltroEstadoPedido
): boolean {

  if (estado === 'TODOS') {
    return true;
  }

  if (estado === 'SIN_ASOCIAR') {
    return fila.estadoRelacionCompra === 'SIN_ASOCIAR';
  }

  if (estado === 'FALTA_COMPRAR') {

    return (
      fila.estadoRelacionCompra === 'ASOCIADA' &&
      fila.estadoAdquisicion === 'PENDIENTE_COMPRA'
    );

  }

  return fila.estadoSeguimiento === estado;

}

export function filtrarPedidos(
  filas: readonly PedidoFila[],
  filtros: Pick<PedidosFiltros, 'busqueda' | 'estado'>
): PedidoFila[] {

  return filas.filter(fila =>

    coincideBusquedaPedido(
      fila,
      filtros.busqueda
    ) &&

    coincideEstadoPedido(
      fila,
      filtros.estado
    )

  );

}
