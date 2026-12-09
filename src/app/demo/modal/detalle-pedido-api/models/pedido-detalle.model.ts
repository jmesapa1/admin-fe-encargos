import type {
  PedidoHttp,
  CompraHttp
} from 'src/app/core/models/http/http.model';

export type EstadoCompraDetalle =
  | 'SIN_ASOCIAR'
  | 'DISPONIBLE'
  | 'NO_DISPONIBLE';

export interface PedidoDetalle {

  pedido: PedidoHttp;

  compra: CompraHttp | null;

  estadoCompra: EstadoCompraDetalle;

  advertenciaCompra: string | null;

}

export interface ResumenFinancieroDetalle {

  total: number;

  totalPagado: number;

  saldo: number;

  totalPagosRegistrados: number;

  cantidadPagos: number;

  historialCompleto: boolean;

  diferenciaHistorial: number;

}
