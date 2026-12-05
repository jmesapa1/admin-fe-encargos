/* eslint-disable @typescript-eslint/no-explicit-any */

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

/**
 * Servicio legacy.
 *
 * Conservado temporalmente para los módulos financieros
 * que actualmente se encuentran en standby.
 *
 * Las lecturas reactivas serán implementadas mediante
 * Cloud Firestore en la nueva arquitectura administrativa.
 */
@Injectable({
  providedIn: 'root'
})
export class PagoStorageService {

  constructor(private http: HttpClient) {}

  obtenerPagos(desde: string, hasta: string): Observable<any> {
    let params = new HttpParams();

    if (desde && hasta) {
      params = params.append('fechainicio', desde);
      params = params.append('fechafin', hasta);
    }

    return this.http.get<any[]>(
      environment.apiUrl + 'app/pagos-data',
      { params }
    );
  }

  obtenerDetallesPago(fechainicio: string, fechafin: string) {
    let params = new HttpParams();

    if (fechainicio && fechafin) {
      params = params.append('fechainicio', fechainicio);
      params = params.append('fechafin', fechafin);
    }

    return this.http.get<any>(
      environment.apiUrl + 'app/pagos-detalle',
      { params }
    );
  }
}
