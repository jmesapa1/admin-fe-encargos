import type { CompraHttp } from '../http/http.model';

import type {
  ConsolidadoHttp
} from './consolidado-http.model';

export interface ConsolidadoListadoResponse {
  success: boolean;
  data: ConsolidadoConCostoHttp[];

  paginacion: {
    page: number;
    limit: number;
    total: number;
    totalPaginas: number;
    tieneAnterior: boolean;
    tieneSiguiente: boolean;
  };

  resumen: {
    total: number;
    totalValorEnvio: number;
    sinValorEnvio: number;
    pendientesSincronizacion: number;
    enTransito: number;
    entregadosDestino: number;
    pendientesRecepcion: number;
    recepcionConfirmada: number;
  };
}

export type ConsolidadoConCostoHttp = ConsolidadoHttp & {
  valorEnvio?: number | null;

  informacionLogistica?: {
    resumenLogistico?: {
      estadoActual?: string | null;
        alertaActiva?: {
          eventoId: string;
          codigo: number;
          titulo: string;
          mensaje: string;
          fecha: string;
          activa: boolean;
          resueltaEn: string | null;
          resueltaPorEventoId: string | null;
        } | null;
    
    } | null;
  } | null;
};

export interface CrearConsolidadoSolicitud {
  guia: string;
  compraIds: string[];
  valorEnvio: number | null;
}

export interface CrearConsolidadoRespuesta {
  consolidado: ConsolidadoConCostoHttp;
  comprasActualizadas: number;
  mensaje: string;
  sincronizacionInicial?: {
    sincronizado: boolean;
    mensaje: string;
  };
}

export interface CandidatosConsolidadoResponse {
  success: boolean;

  data: Array<Pick<
    CompraHttp,
    'alegraId' | 'factura' | 'pedidoId' |
    'seguimiento' | 'modalidad'
  > & {
    fechaPedido: string | null;
  }>;

  paginacion: {
    page: number;
    total: number;
    totalPaginas: number;
    tieneAnterior: boolean;
    tieneSiguiente: boolean;
  };
}


export interface EventoConsolidadoHttp {
  id: string;
  fecha: string;
  codigo: number;
  estado: string;
  estadoOriginal: string;
  progreso: number;
  esAlerta: boolean;
  visibleCliente: boolean;
}

export interface ConsolidadoDetalleHttp
  extends ConsolidadoConCostoHttp {

  compras: Array<CompraHttp & {
    fechaPedido: string | null;
    clienteNombre: string | null;
  }>;

  eventosLogisticos: EventoConsolidadoHttp[];
}
