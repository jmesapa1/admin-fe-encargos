import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface AlertaFinancieraPedido {
  pedidoId: string;
  numeroPedido: string;
  cliente: string;
  producto: string;
  fechaPedido: string | null;
  fechaEntrega: string | null;
  estado: string;
  valorVenta: number;
  saldo: number;
  estadoFactura: string;
  mensaje: string;
}

export interface AlertasFinancierasResultado {
  total: number;
  saldoTotal: number;
  alertas: AlertaFinancieraPedido[];
}


export interface AlertaSaldoVencido {
  pedidoId: string;
  numeroPedido: string;
  cliente: string;
  producto: string;
  fechaPedido: string | null;
  fechaRecepcion: string;
  fechaLimitePago: string;
  diasEnBodega: number;
  diasRetraso: number;
  plazoPagoDias: number;
  estado: string;
  estadoFactura: string;
  valorVenta: number;
  saldo: number;
  mensaje: string;
}

export interface SaldosVencidosResultado {
  total: number;
  plazoPagoDias: number;
  saldoTotal: number;
  alertas: AlertaSaldoVencido[];
}

@Injectable({ providedIn: 'root' })
export class PedidosAlertasFinancierasService {

  private readonly http = inject(HttpClient);


  consultarSaldosVencidos(): Observable<SaldosVencidosResultado> {

    return this.http.get<{
      success: boolean;
      data: SaldosVencidosResultado;
    }>(
      `${environment.apiBaseUrl}/pedidos/alertas/saldos-vencidos-bodega`
    ).pipe(
      map(respuesta => respuesta.data)
    );

  }

  consultar(): Observable<AlertasFinancierasResultado> {
    return this.http.get<{
      success: boolean;
      data: AlertasFinancierasResultado;
    }>(
      `${environment.apiBaseUrl}/pedidos/alertas/entregados-con-saldo`
    ).pipe(map(respuesta => respuesta.data));
  }
}
