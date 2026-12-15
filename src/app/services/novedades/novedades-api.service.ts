import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';

export type TipoNovedad =
  | 'AGOTAMIENTO_EXISTENCIAS'
  | 'DEMORA_PROCESAMIENTO'
  | 'CANCELACION_PROVEEDOR';

export type AlternativaNovedad =
  | 'CONTINUAR_ESPERANDO'
  | 'CAMBIAR_PRODUCTO'
  | 'CAMBIAR_TALLA';

export interface CatalogoNovedad {
  tipo: TipoNovedad;
  nombre: string;
  mensajePublico: string;
  alternativas: AlternativaNovedad[];
}

export interface CrearNovedadSolicitud {
  pedidoId: string;
  tipo: TipoNovedad;
  mensajePublico: string;
  observacionesInternas: string;
}

export interface NovedadHttp {
  id: string;
  pedidoId: string;
  compraId: string | null;
  tipo: TipoNovedad;
  estado: string;
  mensajePublico: string;
  alternativas: AlternativaNovedad[];
}

@Injectable({ providedIn: 'root' })
export class NovedadesApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/novedades`;

  obtenerCatalogo(): Observable<CatalogoNovedad[]> {

    return this.http.get<{
      success: boolean;
      data: CatalogoNovedad[];
    }>(
      `${this.url}/catalogo`
    ).pipe(map(response => response.data));

  }

  crear(
    solicitud: CrearNovedadSolicitud
  ): Observable<NovedadHttp> {

    return this.http.post<{
      success: boolean;
      data: NovedadHttp;
    }>(
      this.url,
      solicitud
    ).pipe(map(response => response.data));

  }

}
