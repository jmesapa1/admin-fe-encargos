import type {
  FechaFirestore
} from '../common/fecha.model';

import type {
  Pedido
} from '../pedidos/pedido.model';

import type {
  Compra
} from '../compras/compra.model';

import type {
  MetodoPago
} from './pago.constants';

import type {
  Pago
} from './pago.model';

export type PagoEnFactura = Pick<
  Pago,
  | 'alegraId'
  | 'numero'
  | 'fecha'
  | 'estado'
  | 'metodoPago'
  | 'origenClasificacion'
  | 'idMedioPago'
  | 'nombreCuenta'
  | 'simulado'
> & {
  valorAplicado: number;
  contabilizado: boolean;
};

export interface ResumenPagos {
  cantidad: number;
  totalRegistrado: number;

  totalCreditosAplicados?: number;

  totalConciliado?: number;
  historialCompleto: boolean;
}

export interface InformacionFinanciera {
  pagos: PagoEnFactura[];
  metodosPago: MetodoPago[];
  resumenPagos: ResumenPagos;
}

export type PedidoConPagos<TFecha = FechaFirestore> =
  Pedido<TFecha> & InformacionFinanciera;

export type CompraConPagos<TFecha = FechaFirestore> =
  Compra<TFecha> & InformacionFinanciera;
