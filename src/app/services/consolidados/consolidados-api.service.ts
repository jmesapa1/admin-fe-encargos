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

}
