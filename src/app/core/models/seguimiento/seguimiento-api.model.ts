import type {
  EstadoSeguimiento
} from './seguimiento.constants';

import type {
  ColeccionSeguimiento,
  Seguimiento
} from './seguimiento.model';

export interface ActualizarSeguimientoRequest {
  estado: EstadoSeguimiento;
  observaciones?: string;
}

export interface ActualizarSeguimientoResult<TFecha> {
  id: string;
  coleccion: ColeccionSeguimiento;
  modificado: boolean;

  principalModificado?: boolean;
  asociadoModificado?: boolean;

  documentoAsociado: {
    id: string;
    coleccion: ColeccionSeguimiento;
  } | null;

  seguimiento: Seguimiento<TFecha>;
  mensaje: string;
}

export interface ActualizarSeguimientoMasivoRequest {
  coleccion: ColeccionSeguimiento;
  ids: string[];
  estado: EstadoSeguimiento;
}

export interface ActualizarSeguimientoMasivoResult<TFecha> {
  operacionId: string;
  coleccion: ColeccionSeguimiento;
  estado: EstadoSeguimiento;

  solicitados: number;
  duplicados: number;
  actualizados: number;
  sinCambios: number;
  fallidos: number;
  asociadosActualizados: number;

  resultados: ActualizarSeguimientoResult<TFecha>[];

  errores: Array<{
    id: string;
    code: string;
    mensaje: string;
  }>;
}
