import type {
  FechaHttp
} from '../common/fecha.model';

import type {
  ApiSuccessResponse
} from '../common/api-response.model';

export type EstadoConsolidado =
  | 'PENDIENTE_SINCRONIZACION'
  | 'EN_TRANSITO'
  | 'ENTREGADO_DESTINO';

export interface ConsolidadoHttp {

  informacionLogistica?: {
    resumenLogistico?: {
      fechaFinalizacionTransporte?: string | null;
      estadoActual?: string | null;
    } | null;
  } | null;



  id: string;

  guia: string;

  transportista: 'LOGISTICS_CARGO';

  compraIds: string[];

  totalCompras: number;

  estado: EstadoConsolidado;

  progresoLogistico: number;

  sincronizacionActiva: boolean;

  recepcionConfirmada: boolean;

  creadoPor: string;

  creadoEn: FechaHttp;

  actualizadoEn: FechaHttp;

  ultimaSincronizacion: FechaHttp | null;

}

export type ConsolidadoHttpResponse =
  ApiSuccessResponse<ConsolidadoHttp>;
