import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';

import { environment } from 'src/environments/environment';

import type { EstadoSeguimiento } from
  'src/app/core/models/seguimiento/seguimiento.constants';

import type { PedidoHttp } from
  'src/app/core/models/http/http.model';

export interface EstadoAvanceHttp {
  estado: EstadoSeguimiento;
  nombre: string;
  siguienteManual: EstadoSeguimiento | null;
}

export interface AvanceLogisticoResult {
  id: string;
  modificado: boolean;
  principalModificado?: boolean;
  asociadoModificado?: boolean;
  seguimiento: PedidoHttp['seguimiento'];
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class AvanceLogisticoApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/seguimiento`;

  obtenerEstados() {

    return this.http.get<{
      success: boolean;
      data: EstadoAvanceHttp[];
    }>(`${this.url}/estados`).pipe(
      map(respuesta => respuesta.data)
    );
  }

  avanzarPedido(id: string, estado: EstadoSeguimiento) {

    return this.http.patch<{
      success: boolean;
      data: AvanceLogisticoResult;
    }>(
      `${this.url}/pedidos/${encodeURIComponent(id)}`,
      {
        estado,
        modo: 'AVANCE'
      }
    ).pipe(
      map(respuesta => respuesta.data)
    );
  }
}
