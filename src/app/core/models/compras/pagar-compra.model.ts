import type {
  CompraHttp,
  PagoHttp
} from '../http/http.model';

export interface PagarCompraRequest {
  idMedioPago: string;
}

export interface PagarCompraResult {
  compraId: string;
  pagoId: string | null;
  pago: PagoHttp | null;
  valorPagado: number;
  saldoAnterior: number;
  saldoActual: number;
  yaPagada: boolean;
  simulado: boolean;
  compra: CompraHttp;
  logistica: {
    compraId: string;
    pedidoId: string | null;
    estado: string;
    modificado: boolean;
  };
  mensaje: string;
}
