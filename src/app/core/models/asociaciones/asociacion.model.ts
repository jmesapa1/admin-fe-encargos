import type {
  EstadoSeguimiento
} from '../seguimiento/seguimiento.constants';

export interface AsociacionRequest {
  pedidoId: string;
  compraId: string;
}

export interface AsociacionResult {
  pedidoId: string;
  compraId: string;

  asociado: boolean;
  modificado: boolean;
  mensaje: string;

  estadoResultante?: EstadoSeguimiento;
}