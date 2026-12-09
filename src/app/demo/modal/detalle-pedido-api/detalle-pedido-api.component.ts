import {
  Component,
  Input,
  OnInit,
  DestroyRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  HttpErrorResponse
} from '@angular/common/http';

import {
  NgbActiveModal
} from '@ng-bootstrap/ng-bootstrap';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  PedidoDetalleService
} from './services/pedido-detalle.service';

import type {
  PedidoDetalle
} from './models/pedido-detalle.model';


import {
  obtenerResumenFinanciero
} from './utils/pedido-detalle-financiero.util';

import type {
  ResumenFinancieroDetalle
} from './models/pedido-detalle.model';

import {
  PedidoDetalleLogisticaService
} from './services/pedido-detalle-logistica.service';

import type {
  PedidoDetalleLogistica
} from './models/pedido-detalle-logistica.model';

import {
  fechaHttpADate
} from 'src/app/core/models/common/fecha.model';

@Component({
  selector: 'app-detalle-pedido-api',
  standalone: true,
  imports: [
    CommonModule
  ],
  templateUrl: './detalle-pedido-api.component.html',
  styleUrls: [
    './detalle-pedido-api.component.scss'
  ]
})
export class DetallePedidoApiComponent implements OnInit {

  @Input({ required: true })
  pedidoId!: string;

  readonly modal = inject(NgbActiveModal);

  private readonly detalleService =
    inject(PedidoDetalleService);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly logisticaService =
    inject(PedidoDetalleLogisticaService);

  logistica: PedidoDetalleLogistica | null = null;

  cargandoLogistica = false;

  errorLogistica: string | null = null;

  readonly convertirFecha = fechaHttpADate;

  detalle: PedidoDetalle | null = null;

  cargando = false;

  error: string | null = null;

  ngOnInit(): void {

    this.cargarDetalle();

  }

  cargarDetalle(): void {

    if (this.cargando) {
      return;
    }

    if (!this.pedidoId?.trim()) {

      this.error = 'El ID del pedido es obligatorio.';

      return;

    }

    this.cargando = true;

    this.error = null;

    this.detalle = null;

    this.detalleService
      .obtenerDetalle(this.pedidoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: detalle => {

          this.detalle = detalle;

          this.cargarLogistica();

          this.cargando = false;

        },

        error: error => {

          this.cargando = false;

          this.error =
            this.obtenerMensajeError(error);

        }

      });

  }

  cargarLogistica(): void {

    if (!this.detalle || this.cargandoLogistica) {
      return;
    }

    this.cargandoLogistica = true;
    this.errorLogistica = null;
    this.logistica = null;

    this.logisticaService
      .obtenerLogistica(this.detalle)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: logistica => {
          this.logistica = logistica;
          this.cargandoLogistica = false;
        },

        error: () => {
          this.cargandoLogistica = false;
          this.errorLogistica =
            'No fue posible cargar el seguimiento logistico.';
        }

      });

  }

  get seguimientoActual() {

    const detalle = this.detalle;

    if (!detalle) {
      return null;
    }

    return detalle.compra?.seguimiento ??
      detalle.pedido.seguimiento;

  }

  get estadoLogisticoActual() {

    return this.logistica?.estados.data?.find(
      estado => estado.estado ===
        this.seguimientoActual?.estado
    ) ?? null;

  }

  get progresoLogistico(): number | null {

    return this.estadoLogisticoActual?.progreso ?? null;

  }

  private obtenerMensajeError(
    error: unknown
  ): string {

    if (error instanceof HttpErrorResponse) {

      if (error.status === 404) {
        return 'No se encontró el pedido solicitado.';
      }

      if (
        error.status === 401 ||
        error.status === 403
      ) {
        return 'No tienes autorización para consultar este pedido.';
      }

      if (error.status === 0) {
        return 'No fue posible conectar con el servidor.';
      }

    }

    return 'No fue posible cargar el detalle del pedido.';

  }

  etiquetaEstado(valor: string | null | undefined): string {

    if (!valor) {
      return 'No disponible';
    }

    const etiquetas: Record<string, string> = {

      open: 'Pendiente de pago',
      closed: 'Pagado',
      void: 'Anulado',
      draft: 'Borrador',

      PENDIENTE_COMPRA: 'Pendiente de compra',
      COMPRADO: 'Comprado',

      BAJO_PEDIDO: 'Bajo pedido',
      ENTREGA_INMEDIATA: 'Entrega inmediata',

      PENDIENTE: 'Pendiente',
      EN_CAMINO_USA: 'En camino USA',
      ENTREGADO_USA: 'Entregado USA',
      EN_CAMINO_MED: 'En camino a MED',
      ESPERA_DESPACHO: 'Espera de despacho',
      ENTREGADO_CLIENTE: 'Entregado al cliente',
      NOVEDAD: 'Novedad',
      CANCELADO: 'Cancelado'

    };

    return etiquetas[valor] ??
      valor.replace(/_/g, ' ');

  }


  get resumenVenta(): ResumenFinancieroDetalle | null {

    return this.detalle
      ? obtenerResumenFinanciero(this.detalle.pedido)
      : null;

  }

  get resumenCompra(): ResumenFinancieroDetalle | null {

    return this.detalle?.compra
      ? obtenerResumenFinanciero(this.detalle.compra)
      : null;

  }

  get utilidadBruta(): number | null {

    if (!this.detalle?.compra) {
      return null;
    }

    const venta = this.detalle.pedido.factura;
    const compra = this.detalle.compra.factura;

    if (
      this.detalle.pedido.seguimiento.estado === 'CANCELADO' ||
      venta.estado === 'void' ||
      compra.estado === 'void'
    ) {
      return null;
    }

    return venta.total - compra.total;

  }

  get margenBruto(): number | null {

    const utilidad = this.utilidadBruta;
    const venta = this.detalle?.pedido.factura.total;

    if (
      utilidad === null ||
      venta === undefined ||
      venta <= 0
    ) {
      return null;
    }

    return (utilidad / venta) * 100;

  }

  etiquetaMetodoPago(
    metodo: string | null | undefined
  ): string {

    const etiquetas: Record<string, string> = {

      EFECTIVO: 'Efectivo',
      TRANSFERENCIA: 'Transferencia',
      TARJETA_CREDITO: 'Tarjeta de credito',
      ADDI: 'Addi',
      SISTECREDITO: 'Sistecredito',
      SIN_CLASIFICAR: 'Sin clasificar'

    };

    return metodo
      ? etiquetas[metodo] ?? metodo
      : 'Sin clasificar';

  }

  cerrar(): void {

    this.modal.dismiss('cerrar');

  }

}
