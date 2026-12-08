import type {
  PedidoFila
} from '../models/pedido-fila.model';

import type {
  PedidosFiltros,
  PedidosResultadoTabla
} from '../models/pedidos-filtros.model';

export function paginarPedidos(
  filas: readonly PedidoFila[],
  filtros: Pick<
    PedidosFiltros,
    'pagina' | 'tamanoPagina'
  >
): PedidosResultadoTabla {

  const totalFiltrado = filas.length;

  const tamanoPagina = filtros.tamanoPagina;

  const totalPaginas = Math.ceil(
    totalFiltrado / tamanoPagina
  );

  const paginaSolicitada =
    Number.isSafeInteger(filtros.pagina)
      ? filtros.pagina
      : 1;

  const pagina = Math.min(
    Math.max(paginaSolicitada, 1),
    Math.max(totalPaginas, 1)
  );

  const inicio = (pagina - 1) * tamanoPagina;

  const fin = Math.min(
    inicio + tamanoPagina,
    totalFiltrado
  );

  return {

    filas: filas.slice(inicio, fin),

    totalFiltrado,

    totalPaginas,

    pagina,

    desde: totalFiltrado === 0
      ? 0
      : inicio + 1,

    hasta: fin

  };

}
