import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  PedidoHttp,
  PedidoHttpResponse,
  PedidosHttpResponse
} from 'src/app/core/models/http/http.model';

@Injectable({
  providedIn: 'root'
})
export class PedidosApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/pedidos`;

  obtenerPedidos(): Observable<PedidoHttp[]> {

    return this.http
      .get<PedidosHttpResponse>(this.url, {
        params: {
          limit: '500'
        }
      })
      .pipe(
        map(response => response.data)
      );
  }

  obtenerPedido(id: string): Observable<PedidoHttp> {

    return this.http
      .get<PedidoHttpResponse>(
        `${this.url}/${encodeURIComponent(id)}`
      )
      .pipe(
        map(response => response.data)
      );
  }
}
