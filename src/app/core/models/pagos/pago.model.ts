import type {
  FechaCalendario,
  FechaFirestore
} from '../common/fecha.model';

import type {
  TipoPago,
  ClasificacionPago,
  MetodoPago,
  OrigenClasificacionPago
} from './pago.constants';

export interface PagoFactura {
  id: string;
  numero: string | null;
  fecha: FechaCalendario | null;
  valorAplicado: number;
  totalFactura: number | null;
}

export interface Pago<TFecha = FechaFirestore> {
  alegraId: string;
  numero: string;

  tipo: TipoPago;
  clasificacion: ClasificacionPago;

  fecha: FechaCalendario;
  valor: number;
  estado: string;

  // Cuenta contable de Alegra
  idMedioPago: string | null;
  nombreCuenta: string | null;
  tipoCuenta: string | null;

  // Clasificacion comercial LEDS
  metodoPago: MetodoPago;
  origenClasificacion: OrigenClasificacionPago;
  paymentMethodAlegra: string | null;

  // Cliente o proveedor
  terceroId: string | null;
  terceroNombre: string | null;

  // Relaciones
  pedidoIds: string[];
  compraIds: string[];
  facturas: PagoFactura[];

  // Informacion adicional
  observaciones: string | null;
  simulado: boolean;
  registradoPor: string | null;

  // Control de sincronizacion
  creadoEn: TFecha;
  sincronizadoEn: TFecha;
}
