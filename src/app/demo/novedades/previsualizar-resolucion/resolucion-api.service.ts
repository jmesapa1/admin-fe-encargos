import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface CancelacionPreview {

  pedidoId: string;

  novedadId: string;

  clienteId: string;

  clienteNombre: string;

  producto: string;

  tipoNovedad: string;

  venta: {
    total: number;
    totalPagado: number;
    saldo: number;
    estado: string;
  };

  pagos: Array<{
    alegraId: string;
    metodoPago: string;
    valorAplicado: number;
    contabilizado: boolean;
  }>;

  creditosAplicados: Array<{
    aplicacionId: string;
    numeroNotaCredito: string;
    facturasOrigenIds: string[];
    metodosPagoOrigen?: string[];
    metodoPagoOrigen?: string | null;
    valorAplicado: number;
    contabilizado: boolean;
  }>;

  historialPagosCompleto: boolean;

  notaCredito: {
    valorTotal: number;
    valorCancelarSaldo: number;
    valorAFavorCliente: number;
    requiereGestionDinero: boolean;
    alternativas: string[];
  };

  compra: {
    simulada?: boolean;
    id: string;
    proveedor: string;
    total: number;
    saldo: number;
    totalPagado: number;
    estadoAdquisicion: string;
    accion: string;
    motivoRevision: string | null;
    requiereConfirmarEntrega: boolean;
  };

  cancelacionDisponible: boolean;

}

export interface PedidoReemplazo {

  simulada?: boolean;

  pedidoId: string;

  numero: string;

  producto: string;

  fecha: string | null;

  total: number;

  totalPagado: number;

  saldo: number;

}

export interface ReemplazoPreview {

  cancelacion: CancelacionPreview;

  destino: PedidoReemplazo;

  traslado: {
    saldoAFavorDisponible: number;
    valorAplicar: number;
    saldoNuevoPedido: number;
    saldoAFavorRestante: number;
  };

}

export interface SolicitudResolucionSimulada {

  solicitudId: string;
  operacion: 'CANCELAR' | 'REEMPLAZAR';
  gestionDinero: 'NINGUNA' | 'SALDO_A_FAVOR' | 'DEVOLUCION' | 'APLICAR_A_OTRO_PEDIDO';
  destinoId: string | null;
  confirmado: true;
  confirmarEntrega: boolean;

}

export interface ResultadoResolucionSimulada {

  id: string;
  aplicada: boolean;
  notaCreditoId?: string;
  pedidoDestinoId?: string | null;
  reutilizada?: boolean;

  plan: {
    pedidoOriginal: {
      valorVenta: number;
      totalPagado: number;
      saldoOriginal: number;
    };
    notaCredito: {
      valorTotal: number;
      valorTrasladar: number;
      saldoRestante: number;
      valorDevolucionPendiente: number;
    };
    pedidoDestino: {
      total: number;
      saldoAnterior: number;
      saldoPrevisto: number;
    } | null;
  };

}

@Injectable({ providedIn: 'root' })
export class ResolucionApiService {

  private readonly http = inject(HttpClient);

  private readonly url =
    `${environment.apiBaseUrl}/pedidos`;

  simularResolucion(
    novedadId: string,
    solicitud: SolicitudResolucionSimulada
  ): Observable<ResultadoResolucionSimulada> {

    return this.http.post<{
      success: boolean;
      data: ResultadoResolucionSimulada;
    }>(
      `${environment.apiBaseUrl}/novedades/${encodeURIComponent(novedadId)}/resolucion/simular`,
      solicitud
    ).pipe(map(r => r.data));

  }

  aplicarResolucionSimulada(
    novedadId: string,
    operacionId: string
  ): Observable<ResultadoResolucionSimulada> {

    return this.http.post<{
      success: boolean;
      data: ResultadoResolucionSimulada;
    }>(
      `${environment.apiBaseUrl}/novedades/${encodeURIComponent(novedadId)}/resolucion/aplicar-simulada`,
      {
        operacionId,
        confirmado: true
      }
    ).pipe(map(r => r.data));

  }

  previsualizar(
    id: string
  ): Observable<CancelacionPreview> {

    return this.http.get<{
      success: boolean;
      data: CancelacionPreview;
    }>(
      `${this.url}/${encodeURIComponent(id)}/cancelacion/preview`
    ).pipe(map(r => r.data));

  }

  candidatos(
    id: string
  ): Observable<PedidoReemplazo[]> {

    return this.http.get<{
      success: boolean;
      data: {
        candidatos: PedidoReemplazo[];
      };
    }>(
      `${this.url}/${encodeURIComponent(id)}/reemplazos`
    ).pipe(map(r => r.data.candidatos));

  }

  previsualizarReemplazo(
    origen: string,
    destino: string
  ): Observable<ReemplazoPreview> {

    return this.http.get<{
      success: boolean;
      data: ReemplazoPreview;
    }>(
      `${this.url}/${encodeURIComponent(origen)}/reemplazos/${encodeURIComponent(destino)}/preview`
    ).pipe(map(r => r.data));

  }

}
