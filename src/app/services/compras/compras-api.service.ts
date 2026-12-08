import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from 'src/environments/environment';

import type {
  CompraHttp,
  CompraHttpResponse,
  ComprasHttpResponse
} from 'src/app/core/models/http/http.model';

@Injectable({
  providedIn: 'root'
})
export class ComprasApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/compras`;

  obtenerCompras(): Observable<CompraHttp[]> {

    return this.http
      .get<ComprasHttpResponse>(this.url, {
        params: {
          limit: '500'
        }
      })
      .pipe(
        map(response => response.data)
      );
  }

  obtenerCompra(id: string): Observable<CompraHttp> {

    return this.http
      .get<CompraHttpResponse>(
        `${this.url}/${encodeURIComponent(id)}`
      )
      .pipe(
        map(response => response.data)
      );
  }
}
