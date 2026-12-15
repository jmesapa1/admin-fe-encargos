import type {
  FechaHttp
} from '../common/fecha.model';

import type {
  ApiSuccessResponse,
  ApiListResponse
} from '../common/api-response.model';

import type {
  PedidoConPagos,
  CompraConPagos
} from '../pagos/pago-factura.model';

import type {
  Pago
} from '../pagos/pago.model';

import type {
  Proveedor
} from '../proveedores/proveedor.model';

import type {
  MedioPago
} from '../medios-pago/medio-pago.model';

import type {
  EstadoSeguimiento
} from '../seguimiento/seguimiento.constants';

// Entidades HTTP.

export interface CreditoAplicadoHttp {

  aplicacionId: string;

  notaCreditoId: string;

  numeroNotaCredito: string;

  facturasOrigenIds: string[];
  metodosPagoOrigen?: string[];
  metodoPagoOrigen?: string | null;

  fecha: string | null;

  fechaNotaCredito: string;

  estado: string;

  valorAplicado: number;

  contabilizado: boolean;

}

export interface NotaCreditoOrigenHttp {

  notaCreditoId: string;

  numeroNotaCredito: string;

  fecha: string;

  estado: string;

  valorAcreditado: number;

  saldoDisponible: number;

  saldoDisponibleIndividual?: number;
  valorPendienteDevolucion?: number;

  valorTrasladado?: number;

  facturasDestinoIds?: string[];

}

export type PedidoHttp =
  PedidoConPagos<FechaHttp> & {
    contactoCliente?: {
      identificacion: string | null;
      celular: string | null;
      correo: string | null;
    } | null;

    creditosAplicados?: CreditoAplicadoHttp[];

    notasCreditoOrigen?: NotaCreditoOrigenHttp[];

  };

export type CompraHttp =
  CompraConPagos<FechaHttp>;

export type PagoHttp =
  Pago<FechaHttp>;

export type ProveedorHttp =
  Proveedor<FechaHttp>;

// Listados generales.

export type PedidosHttpResponse =
  ApiSuccessResponse<PedidoHttp[]>;

export type ComprasHttpResponse =
  ApiSuccessResponse<CompraHttp[]>;

// Consultas individuales.

export type PedidoHttpResponse =
  ApiSuccessResponse<PedidoHttp>;

export type CompraHttpResponse =
  ApiSuccessResponse<CompraHttp>;

// Listados con total.

export type PagosHttpResponse =
  ApiListResponse<PagoHttp>;

export type ProveedoresHttpResponse =
  ApiListResponse<ProveedorHttp>;

export type MediosPagoHttpResponse =
  ApiListResponse<MedioPago>;

// Catalogo de estados logisticos.

export interface EstadoSeguimientoHttp {
  estado: EstadoSeguimiento;
  nombre: string;
  nombreCliente: string;
  progreso: number | null;
  orden: number | null;
  excepcional: boolean;
}

export type EstadosSeguimientoHttpResponse =
  ApiSuccessResponse<EstadoSeguimientoHttp[]>;


/**
 * Resultado del registro de un abono de venta.
 */
export interface RegistrarAbonoHttpResult {
  pedidoId: string;
  pagoId: string;
  valorPagado: number;
  saldoAnterior: number;
  saldoActual: number;
  simulado: boolean;
  pago: PagoHttp;
  pedido: PedidoHttp;
  mensaje: string;
}

export type RegistrarAbonoHttpResponse =
  ApiSuccessResponse<RegistrarAbonoHttpResult>;
