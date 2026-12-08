import type {
  PedidoFila
} from '../models/pedido-fila.model';

import type {
  PedidosFiltros
} from '../models/pedidos-filtros.model';

const comparadorTexto = new Intl.Collator('es-CO', {
  numeric: true,
  sensitivity: 'base'
});

export function ordenarPedidos(
  filas: readonly PedidoFila[],
  filtros: Pick<
    PedidosFiltros,
    'columnaOrden' | 'direccionOrden'
  >
): PedidoFila[] {

  const direccion =
    filtros.direccionOrden === 'asc' ? 1 : -1;

  return [...filas].sort((a, b) => {

    const valorA = a[filtros.columnaOrden];
    const valorB = b[filtros.columnaOrden];

    const desempate = () =>
      comparadorTexto.compare(b.id, a.id);

    if (valorA == null && valorB == null) {
      return desempate();
    }

    if (valorA == null) {
      return 1;
    }

    if (valorB == null) {
      return -1;
    }

    let resultado: number;

    if (
      typeof valorA === 'number' &&
      typeof valorB === 'number'
    ) {

      resultado = valorA - valorB;

    } else {

      resultado = comparadorTexto.compare(
        String(valorA),
        String(valorB)
      );

    }

    if (resultado === 0) {
      return desempate();
    }

    return resultado * direccion;

  });

}
