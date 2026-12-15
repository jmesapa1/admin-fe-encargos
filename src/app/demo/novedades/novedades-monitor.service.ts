import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface NovedadMonitorHttp {

  id: string;
  pedidoId: string;
  compraId: string | null;
  clienteId: string | null;
  proveedorId: string | null;

  productoNombre: string;

  tipo: string;
  estado: string;
  estadoLogisticoAnterior: string;

  mensajePublico: string;
  observacionesInternas: string;

  alternativas: string[];
  alternativaSeleccionada: string | null;
  solucionAplicada: string | null;

  fechaCreacion: unknown;
  fechaResolucion: unknown;
  actualizadoEn: unknown;

  impactoEconomico: {
    valorCompraOriginal: number;
    dineroPendienteRecuperar: number;
    dineroRecuperado: number;
    costosAdicionales: number;
    perdidaConfirmada: number;
    observaciones: string;
  };

  historialInterno: Array<{
    id: string;
    accion: string;
    descripcion: string;
    usuarioId: string;
    fecha: unknown;
  }>;

  historialPublico: Array<{
    id: string;
    mensaje: string;
    fecha: unknown;
  }>;

}

export interface NovedadesMonitorResultado {

  total: number;
  activas: number;
  pendientesCliente: number;
  solucionadas: number;
  perdidasEconomicas: number;

  novedades: NovedadMonitorHttp[];

}

@Injectable({ providedIn: 'root' })
export class NovedadesMonitorService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/novedades`;

  listar(): Observable<NovedadesMonitorResultado> {

    return this.http.get<{
      success: boolean;
      data: NovedadesMonitorResultado;
    }>(this.url)
      .pipe(map(respuesta => respuesta.data));

  }

  obtener(id: string): Observable<NovedadMonitorHttp> {

    return this.http.get<{
      success: boolean;
      data: NovedadMonitorHttp;
    }>(
      `${this.url}/${encodeURIComponent(id)}`
    ).pipe(map(respuesta => respuesta.data));

  }

}
