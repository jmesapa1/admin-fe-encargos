import type {
  MetodoPagoCliente
} from './pago.constants';

export interface RegistrarAbonoRequest {
  valorPago: number;
  metodoPago: MetodoPagoCliente;
}

export interface PagarCompraRequest {
  idMedioPago: string;
}
