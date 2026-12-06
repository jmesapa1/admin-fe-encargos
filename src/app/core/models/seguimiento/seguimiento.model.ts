import type { FechaFirestore } from '../common/fecha.model';

import type {
  EstadoSeguimiento
} from './seguimiento.constants';

export type ColeccionSeguimiento =
  | 'pedidos'
  | 'compras';

export interface FechasSeguimiento<TFecha = FechaFirestore> {
  enCaminoUsa: TFecha | null;
  entregadoUsa: TFecha | null;
  enCaminoMed: TFecha | null;
  esperaDespacho: TFecha | null;
  entregadoCliente: TFecha | null;
}

export interface Seguimiento<TFecha = FechaFirestore> {
  estado: EstadoSeguimiento;
  observaciones: string;

  fechas?: FechasSeguimiento<TFecha>;

  actualizadoEn?: TFecha | null;
  actualizadoPor?: string | null;
}

export interface SeguimientoEvento<TFecha = FechaFirestore> {
  estadoAnterior: EstadoSeguimiento;
  estadoNuevo: EstadoSeguimiento;

  observacionesAnteriores: string;
  observaciones: string;

  fecha: TFecha;
  usuarioId: string;

  origen: ColeccionSeguimiento;
  origenId: string;

  actualizacionAutomatica: boolean;
  operacionId: string;
  loteId?: string;
}
