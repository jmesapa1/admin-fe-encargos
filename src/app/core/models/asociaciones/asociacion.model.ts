import type { Compra } from '../compras/compra.model';
import type { FechaHttp } from '../common/fecha.model';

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

export type CoincidenciaProducto =
  | 'ID'
  | 'NOMBRE';

export interface CompraCandidata {
  compra: Compra<FechaHttp>;
  coincidencia: CoincidenciaProducto;
}

export interface AsociacionCandidatos {
  pedidoId: string;
  productoId: string | null;
  productoNombre: string;
  total: number;
  candidatos: CompraCandidata[];
}

export interface AsociacionCandidatosHttpResponse {
  success: true;
  data: AsociacionCandidatos;
}
