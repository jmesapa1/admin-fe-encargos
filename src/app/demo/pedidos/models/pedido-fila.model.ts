import type {
  PedidoHttp,
  CompraHttp
} from 'src/app/core/models/http/http.model';

export type EstadoRelacionCompra =
  | 'SIN_ASOCIAR'
  | 'ASOCIADA'
  | 'NO_CARGADA';

export interface PedidoFila {

  id: string;

  clienteId: string | null;
  clienteNombre: string;
  totalPedidosPorEntregar: number | null;

  producto: string;
  fecha: string | null;

  valorVenta: number;
  totalPagado: number;
  saldoVenta: number;

  compraId: string | null;

  proveedorId: string | null;
  proveedorNombre: string | null;

  valorCompra: number | null;
  saldoCompra: number | null;

  consolidadoId: string | null;

  estadoFinanciero: PedidoHttp['factura']['estado'];

  estadoSeguimiento: PedidoHttp['seguimiento']['estado'];

  estadoAdquisicion: CompraHttp['estadoAdquisicion'] | null;

  estadoRelacionCompra: EstadoRelacionCompra;

  pedido: PedidoHttp;
  compra: CompraHttp | null;
}
