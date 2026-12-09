import type {
  FechaHttp
} from '../common/fecha.model';

import type {
  ApiSuccessResponse
} from '../common/api-response.model';

import type {
  EstadoSeguimiento
} from './seguimiento.constants';

export type ColeccionSeguimiento =
  | 'pedidos'
  | 'compras';

export interface SeguimientoEventoHttp {

  estadoAnterior: EstadoSeguimiento;

  estadoNuevo: EstadoSeguimiento;

  observacionesAnteriores: string;

  observaciones: string;

  fecha: FechaHttp;

  usuarioId: string;

  origen: ColeccionSeguimiento;

  origenId: string;

  actualizacionAutomatica: boolean;

  operacionId: string;

  loteId?: string;

}

export type HistorialSeguimientoHttpResponse =
  ApiSuccessResponse<SeguimientoEventoHttp[]>;
