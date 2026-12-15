
import { ConsolidadosApiService }
  from 'src/app/services/consolidados/consolidados-api.service';

import type { ConsolidadoConCostoHttp }
  from 'src/app/core/models/consolidados/consolidado-listado.model';

import { obtenerLogoMetodoPago } from 'src/app/core/models/pagos/pago.constants';
import {
  Component,
  Input,
  OnInit,
  DestroyRef,
  TemplateRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  HttpErrorResponse
} from '@angular/common/http';

import {
  NgbActiveModal,
  NgbModal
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

import {
  obtenerEstadoVisual
} from 'src/app/core/models/seguimiento/seguimiento-visual.constants';

import type {
  PedidoHttp
} from 'src/app/core/models/http/http.model';

import {
  obtenerPedidosPorEntregarCliente
} from 'src/app/demo/pedidos/utils/pedidos-por-entregar.util';

import { Subscription } from 'rxjs';

import {
  ProductosApiService
} from 'src/app/services/productos/productos-api.service';

import type {
  ProductoImagen
} from 'src/app/core/models/productos/producto.model';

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

  @Input()
  onConsolidadoActualizado: (() => void) | null = null;

  private readonly consolidadosGC =
    inject(ConsolidadosApiService);

  gcAsignacionAbierta = false;
  gcCargandoConsolidados = false;
  gcGuardando = false;

  gcError: string | null = null;
  gcExito: string | null = null;

  gcConsolidados: ConsolidadoConCostoHttp[] = [];
  gcSeleccionado = '';
  gcBusqueda = '';
  gcPagina = 1;
  gcTotalPaginas = 1;


  get alertaRecepcionDetalleGC() {

    const consolidado =
      this.logistica?.consolidado.data;

    if (
      !this.puedeAsignarConsolidado ||
      consolidado?.estado !== 'ENTREGADO_DESTINO'
    ) {
      return null;
    }

    const fecha =
      consolidado.informacionLogistica
        ?.resumenLogistico
        ?.fechaFinalizacionTransporte;

    if (!fecha) return null;

    const fechaEntrega = Date.parse(fecha);

    if (!Number.isFinite(fechaEntrega)) return null;

    const dias = Math.floor(
      (Date.now() - fechaEntrega) /
      (24 * 60 * 60 * 1000)
    );

    return dias >= 5
      ? { dias, fecha }
      : null;
  }

  get puedeAsignarConsolidado(): boolean {

    const data = this.detalle;
    const compra = data?.compra;

    if (!data || !compra) {
      return false;
    }

    if (
      compra.estadoAdquisicion !== 'COMPRADO' ||
      compra.factura.saldo !== 0 ||
      compra.factura.proveedorId === '1045'
    ) {
      return false;
    }

    const bloqueado = (
      seguimiento: {
        estado: string;
        fechas?: {
          esperaDespacho?: unknown;
          entregadoCliente?: unknown;
        } | null;
      } | null | undefined
    ) =>
      [
        'ESPERA_DESPACHO',
        'ENTREGADO_CLIENTE',
        'CANCELADO'
      ].includes(seguimiento?.estado ?? '') ||
      Boolean(seguimiento?.fechas?.esperaDespacho) ||
      Boolean(seguimiento?.fechas?.entregadoCliente);

    return !bloqueado(data.pedido.seguimiento) &&
      !bloqueado(compra.seguimiento);
  }

  get gcDestinoSeleccionado() {
    return this.gcConsolidados.find(
      c => c.id === this.gcSeleccionado
    ) ?? null;
  }

  abrirAsignacionConsolidado(): void {

    if (
      !this.puedeAsignarConsolidado ||
      this.gcGuardando ||
      this.gcCargandoConsolidados
    ) {
      return;
    }

    this.gcAsignacionAbierta = true;
    this.gcExito = null;
    this.gcError = null;
    this.gcBusqueda = '';
    this.gcSeleccionado = '';
    this.cargarConsolidadosGC(1);
  }

  cerrarAsignacionConsolidado(): void {

    if (this.gcGuardando) {
      return;
    }

    this.gcAsignacionAbierta = false;
    this.gcSeleccionado = '';
    this.gcError = null;
  }

  buscarConsolidadosGC(busqueda: string): void {

    this.gcBusqueda = busqueda.trim();
    this.cargarConsolidadosGC(1);
  }

  cargarConsolidadosGC(pagina: number): void {

    if (
      this.gcCargandoConsolidados ||
      this.gcGuardando
    ) {
      return;
    }

    this.gcCargandoConsolidados = true;
    this.gcError = null;
    this.gcSeleccionado = '';

    this.consolidadosGC
      .listarConsolidados(
        pagina,
        20,
        this.gcBusqueda,
        'TODOS'
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: resultado => {

          this.gcCargandoConsolidados = false;
          this.gcConsolidados = resultado.data;
          this.gcPagina = resultado.paginacion.page;
          this.gcTotalPaginas =
            resultado.paginacion.totalPaginas;
        },

        error: error => {

          this.gcCargandoConsolidados = false;
          this.gcConsolidados = [];
          this.gcError = error?.error?.message ??
            'No fue posible consultar los consolidados.';
        }
      });
  }

  guardarAsignacionConsolidado(): void {

    if (
      !this.puedeAsignarConsolidado ||
      !this.gcDestinoSeleccionado ||
      this.gcGuardando ||
      this.cargando ||
      this.cargandoLogistica
    ) {
      return;
    }

    this.gcGuardando = true;
    this.gcError = null;

    this.consolidadosGC
      .reasignarConsolidadoGC(
        this.pedidoId,
        this.gcSeleccionado
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: respuesta => {

          this.gcGuardando = false;
          this.gcAsignacionAbierta = false;
          this.gcExito = respuesta.data.mensaje;

          this.onConsolidadoActualizado?.();

          this.cargarDetalle();
        },

        error: error => {

          this.gcGuardando = false;

          this.gcError = error?.error?.message ??
            'No fue posible asignar el consolidado.';
        }
      });
  }



  readonly logoMetodoPago = obtenerLogoMetodoPago;


  @Input({ required: true })
  pedidoId!: string;

  @Input()
  pedidosMonitor: readonly PedidoHttp[] | null = null;

  @Input()
  pedidosFaltaComprar: ReadonlySet<string> = new Set<string>();

  estadoVisualPedidoPendiente(pedido: PedidoHttp) {

    const estado = pedido.seguimiento.estado;

    if (estado !== 'PENDIENTE') {
      return this.estadoVisual(estado);
    }

    const faltaComprar =
      this.detalle?.pedido.alegraId === pedido.alegraId
        ? this.detalle?.compra?.estadoAdquisicion === 'PENDIENTE_COMPRA'
        : this.pedidosFaltaComprar.has(pedido.alegraId);

    return this.estadoVisual(
      faltaComprar ? 'FALTA_COMPRAR' : estado
    );
  }


  pedidosPendientesExpandido = false;

  abrirPedidoOrigen(pedidoId: string): void {

    const id = String(pedidoId ?? '').trim();

    if (
      !id ||
      id === this.pedidoId ||
      this.cargando ||
      this.cargandoLogistica
    ) {
      return;
    }

    const permitido =
      (this.detalle?.pedido.creditosAplicados ?? [])
        .some(credito =>
          credito.facturasOrigenIds.includes(id)
        );

    if (!permitido) return;

    const referencia = this.modalService.open(
      DetallePedidoApiComponent,
      {
        size: 'xl',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        ariaLabelledBy: 'detalle-pedido-api-title'
      }
    );

    const componente: DetallePedidoApiComponent =
      referencia.componentInstance;

    componente.pedidoId = id;

    componente.pedidosMonitor = this.pedidosMonitor;

    componente.pedidosFaltaComprar =
      this.pedidosFaltaComprar;

    componente.onConsolidadoActualizado =
      this.onConsolidadoActualizado;

  }

  seleccionarPedido(pedidoId: string): void {

    const id = pedidoId?.trim();

    if (
      !id ||
      id === this.pedidoId ||
      this.gcGuardando ||
      this.gcCargandoConsolidados ||
      this.cargando ||
      this.cargandoLogistica
    ) {
      return;
    }

    const permitido = this.pedidosPendientesCliente.some(
      pedido => pedido.alegraId === id
    );

    if (!permitido) {
      return;
    }

    this.pedidosPendientesExpandido = true;

    this.cerrarAsignacionConsolidado();
    this.gcExito = null;
    this.pedidoId = id;

    this.cargarDetalle();

  }

  get pedidosPendientesCliente(): PedidoHttp[] {

    if (!this.detalle || !this.pedidosMonitor) {
      return [];
    }

    const pedidoActual = this.detalle.pedido;

    const pedidos = this.pedidosMonitor.filter(
      pedido => pedido.alegraId !== pedidoActual.alegraId
    );

    return obtenerPedidosPorEntregarCliente(
      [...pedidos, pedidoActual],
      pedidoActual.factura.clienteId
    ).sort((a, b) =>
      (b.factura.fecha ?? '').localeCompare(
        a.factura.fecha ?? ''
      )
    );
  }

  readonly modal = inject(NgbActiveModal);

  private readonly detalleService =
    inject(PedidoDetalleService);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly logisticaService =
    inject(PedidoDetalleLogisticaService);

  private readonly productosApi =
    inject(ProductosApiService);

  private consultaFotografia: Subscription | null = null;

  private readonly modalService = inject(NgbModal);

  zoomFotografia = 100;

  errorVisorFotografia = false;

  fotografiaProducto: ProductoImagen | null = null;

  cargandoFotografia = false;

  cargandoArchivoImagen = false;

  errorFotografia: string | null = null;

  logistica: PedidoDetalleLogistica | null = null;

  cargandoLogistica = false;

  errorLogistica: string | null = null;

  readonly convertirFecha = fechaHttpADate;

  readonly estadoVisual = obtenerEstadoVisual;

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

    this.limpiarFotografia();

    this.detalle = null;
    this.logistica = null;
    this.errorLogistica = null;

    this.detalleService
      .obtenerDetalle(this.pedidoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: detalle => {

          this.detalle = detalle;

          if (this.pedidosMonitor) {

            this.pedidosMonitor = [
              ...this.pedidosMonitor.filter(
                pedido =>
                  pedido.alegraId !== detalle.pedido.alegraId
              ),
              detalle.pedido
            ];

          }

          this.cargarFotografia();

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

  abrirVisorFotografia(
    plantilla: TemplateRef<unknown>
  ): void {

    if (
      !this.fotografiaProducto ||
      this.cargandoArchivoImagen
    ) {
      return;
    }

    this.zoomFotografia = 100;
    this.errorVisorFotografia = false;

    this.modalService.open(plantilla, {
      size: 'xl',
      centered: true,
      scrollable: true,
      keyboard: true,
      backdrop: 'static',
      ariaLabelledBy: 'visor-fotografia-title'
    });

  }

  cambiarZoomFotografia(incremento: number): void {

    this.zoomFotografia = Math.min(
      300,
      Math.max(100, this.zoomFotografia + incremento)
    );

  }

  restablecerZoomFotografia(): void {

    this.zoomFotografia = 100;

  }

  private limpiarFotografia(): void {

    this.consultaFotografia?.unsubscribe();

    this.consultaFotografia = null;

    this.fotografiaProducto = null;

    this.cargandoFotografia = false;

    this.cargandoArchivoImagen = false;

    this.errorFotografia = null;

  }

  cargarFotografia(): void {

    this.limpiarFotografia();

    const productoId =
      this.detalle?.pedido.factura.productoId?.trim();

    if (!productoId) {
      this.errorFotografia =
        'Producto sin identificador de Alegra.';
      return;
    }

    this.cargandoFotografia = true;

    this.consultaFotografia = this.productosApi
      .obtenerProducto(productoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: producto => {

          this.cargandoFotografia = false;

          const imagenes = producto.imagenes.filter(
            imagen =>
              typeof imagen.url === 'string' &&
              imagen.url.startsWith('https://')
          );

          this.fotografiaProducto =
            imagenes.find(imagen => imagen.favorita) ??
            imagenes[0] ??
            null;

          this.cargandoArchivoImagen =
            this.fotografiaProducto !== null;

        },

        error: () => {

          this.cargandoFotografia = false;

          this.errorFotografia =
            'No fue posible consultar la fotografía.';

        }

      });

  }

  fotografiaCargada(imagen: ProductoImagen): void {

    if (this.fotografiaProducto !== imagen) {
      return;
    }

    this.cargandoArchivoImagen = false;

  }

  fotografiaNoDisponible(imagen: ProductoImagen): void {

    if (this.fotografiaProducto !== imagen) {
      return;
    }

    this.cargandoArchivoImagen = false;

    this.fotografiaProducto = null;

    this.errorFotografia =
      'No fue posible visualizar la fotografía.';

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
    if (this.gcGuardando) return;

    this.modal.dismiss('cerrar');

  }

}
