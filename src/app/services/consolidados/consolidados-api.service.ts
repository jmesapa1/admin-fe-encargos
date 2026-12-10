
export interface AlertaRecepcionGC {
  pedidoId: string;
  compraId: string;
  consolidadoId: string;
  producto: string;
  fechaEntregaConsolidado: string;
  diasSinRecepcion: number;
  mensaje: string;
}


import type { ConsolidadoDetalleHttp }
  from 'src/app/core/models/consolidados/consolidado-listado.model';

import type {
  CrearConsolidadoSolicitud,
  CrearConsolidadoRespuesta,
  CandidatosConsolidadoResponse,
  ConsolidadoConCostoHttp
} from 'src/app/core/models/consolidados/consolidado-listado.model';

import type {
  ConsolidadoListadoResponse
} from 'src/app/core/models/consolidados/consolidado-listado.model';

import { Injectable, inject } from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  Observable,
  map
} from 'rxjs';

import {
  environment
} from 'src/environments/environment';

import type {
  ConsolidadoHttp,
  ConsolidadoHttpResponse
} from 'src/app/core/models/consolidados/consolidado-http.model';

@Injectable({
  providedIn: 'root'
})
export class ConsolidadosApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/consolidados`;

  obtenerConsolidado(
    id: string
  ): Observable<ConsolidadoHttp> {

    return this.http
      .get<ConsolidadoHttpResponse>(
        `${this.url}/${encodeURIComponent(id)}`
      )
      .pipe(
        map(response => response.data)
      );

  }


  listarConsolidados(
    page: number,
    limit: number,
    search: string,
    estado: string
  ) {

    return this.http.get<ConsolidadoListadoResponse>(
      `${environment.apiBaseUrl}/consolidados`,
      {
        params: {
          page: String(page),
          limit: String(limit),
          search,
          estado
        }
      }
    );
  }


  consultarCandidatosGC(
    page: number,
    search: string,
    estado: string
  ) {

    return this.http.get<CandidatosConsolidadoResponse>(
      `${environment.apiBaseUrl}/consolidados/candidatos`,
      {
        params: {
          page: String(page),
          limit: '20',
          search,
          estado,
          modalidad: 'TODOS'
        }
      }
    );
  }

  crearConsolidadoGC(solicitud: CrearConsolidadoSolicitud) {

    return this.http.post<{
      success: boolean;
      data: CrearConsolidadoRespuesta;
    }>(
      `${environment.apiBaseUrl}/consolidados`,
      solicitud
    );
  }

  actualizarValorEnvioGC(
    id: string,
    valorEnvio: number | null
  ) {

    return this.http.patch<{
      success: boolean;
      data: {
        consolidado: ConsolidadoConCostoHttp;
        modificado: boolean;
        mensaje: string;
      };
    }>(
      `${environment.apiBaseUrl}/consolidados/${encodeURIComponent(id)}/valor-envio`,
      { valorEnvio }
    );
  }


  sincronizarConsolidadoGC(id: string) {

    return this.http.post<{
      success: boolean;
      data: {
        sincronizado: boolean;
        progresoActual: number;
        transporteFinalizado: boolean;
        mensaje: string;
      };
    }>(
      `${environment.apiBaseUrl}/consolidados/${encodeURIComponent(id)}/seguimiento/sincronizar`,
      {}
    );
  }


  reasignarConsolidadoGC(
    pedidoId: string,
    consolidadoId: string
  ) {

    return this.http.patch<{
      success: boolean;
      data: {
        modificado: boolean;
        pedidoId: string;
        consolidadoId: string;
        estado: string;
        mensaje: string;
      };
    }>(
      `${this.url}/pedidos/${encodeURIComponent(pedidoId)}/reasignar`,
      { consolidadoId }
    );
  }


  obtenerDetalleConsolidadoGC(id: string) {

    return this.http.get<{
      success: boolean;
      data: ConsolidadoDetalleHttp;
    }>(
      `${this.url}/${encodeURIComponent(id)}`
    ).pipe(
      map(respuesta => respuesta.data)
    );
  }


  sincronizarActivosGC() {

    return this.http.post<{
      success: boolean;
      data: {
        candidatos: number;
        procesados: number;
        sincronizados: number;
        omitidos: number;
        fallidos: number;
        pendientes: number;
        transportesFinalizados: number;
        errores: Array<{
          consolidadoId: string;
          codigo: string;
          mensaje: string;
        }>;
      };
    }>(
      `${this.url}/seguimiento/sincronizar-activos`,
      {}
    );
  }


  consultarAlertasRecepcionGC() {

    return this.http.get<{
      success: boolean;
      data: {
        total: number;
        diasParaAlerta: number;
        alertas: AlertaRecepcionGC[];
      };
    }>(
      `${this.url}/alertas/recepcion`
    ).pipe(
      map(respuesta => respuesta.data)
    );
  }

}
