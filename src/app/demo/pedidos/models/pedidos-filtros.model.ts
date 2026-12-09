import type {
  EstadoSeguimiento
} from 'src/app/core/models/seguimiento/seguimiento.constants';

import type {
  PedidoFila
} from './pedido-fila.model';

export type FiltroEstadoPedido =
  | 'TODOS'
  | 'SIN_ASOCIAR'
  | 'FALTA_COMPRAR'
  | EstadoSeguimiento;

export type ColumnaOrdenPedido = keyof Pick<
  PedidoFila,
  | 'id'
  | 'clienteNombre'
  | 'producto'
  | 'fecha'
  | 'valorVenta'
  | 'saldoVenta'
  | 'valorCompra'
  | 'totalPagado'
  | 'consolidadoId'
  | 'estadoSeguimiento'
>;

export type DireccionOrdenPedido =
  | 'asc'
  | 'desc';

export type TamanoPaginaPedidos =
  | 10
  | 50
  | 100;

export interface PedidosFiltros {

  busqueda: string;

  estado: FiltroEstadoPedido;

  columnaOrden: ColumnaOrdenPedido;

  direccionOrden: DireccionOrdenPedido;

  pagina: number;

  tamanoPagina: TamanoPaginaPedidos;

}

export interface PedidosResultadoTabla {

  filas: PedidoFila[];

  totalFiltrado: number;

  totalPaginas: number;

  pagina: number;

  desde: number;

  hasta: number;

}

export const TAMANOS_PAGINA_PEDIDOS = [
  10,
  50,
  100
] as const;

export function crearFiltrosIniciales(): PedidosFiltros {

  return {
    busqueda: '',
    estado: 'TODOS',
    columnaOrden: 'fecha',
    direccionOrden: 'desc',
    pagina: 1,
    tamanoPagina: 10
  };

}
