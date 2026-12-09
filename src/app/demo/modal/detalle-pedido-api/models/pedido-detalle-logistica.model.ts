import type {
  EstadoSeguimientoHttp
} from 'src/app/core/models/http/http.model';

import type {
  SeguimientoEventoHttp
} from 'src/app/core/models/seguimiento/seguimiento-http.model';

import type {
  ConsolidadoHttp
} from 'src/app/core/models/consolidados/consolidado-http.model';

export type EstadoConsultaLogistica =
  | 'DISPONIBLE'
  | 'NO_APLICA'
  | 'ERROR';

export interface ConsultaLogistica<T> {

  estado: EstadoConsultaLogistica;

  data: T | null;

  advertencia: string | null;

}

export interface PedidoDetalleLogistica {

  estados: ConsultaLogistica<EstadoSeguimientoHttp[]>;

  historialPedido: ConsultaLogistica<SeguimientoEventoHttp[]>;

  historialCompra: ConsultaLogistica<SeguimientoEventoHttp[]>;

  consolidado: ConsultaLogistica<ConsolidadoHttp>;

}
