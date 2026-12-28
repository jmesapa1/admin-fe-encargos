import { inject as injectSyncPedidos } from '@angular/core';
import { HttpClient as HttpSyncPedidos, HttpErrorResponse as ErrorSyncPedidos } from '@angular/common/http';
import { firstValueFrom as respuestaSyncPedidos } from 'rxjs';
import { environment as entornoSyncPedidos } from 'src/environments/environment';

import {
  GenerarNovedadApiComponent
} from '../modal/generar-novedad-api/generar-novedad-api.component';


import type {
  SaldosVencidosResultado
} from 'src/app/services/pedidos/pedidos-alertas-financieras.service';


import {
  PedidosAlertasFinancierasService,
  AlertaFinancieraPedido,
  AlertasFinancierasResultado
} from 'src/app/services/pedidos/pedidos-alertas-financieras.service';

import {
  PedidosApiService as PedidosApiFinanciero
} from 'src/app/services/pedidos/pedidos-api.service';


import {
  ConsolidadosApiService
} from 'src/app/services/consolidados/consolidados-api.service';

import type {
  AlertaRecepcionGC
} from 'src/app/services/consolidados/consolidados-api.service';

import { AvanceLogisticoApiComponent } from
  '../modal/avance-logistico-api/avance-logistico-api.component';

import {
  AvanceLogisticoApiService
} from 'src/app/services/seguimiento/avance-logistico-api.service';

import type {
  EstadoAvanceHttp,
  AvanceLogisticoResult
} from 'src/app/services/seguimiento/avance-logistico-api.service';

import { RealizarCompraApiComponent } from
  '../modal/realizar-compra-api/realizar-compra-api.component';
import { ComprasApiService } from 'src/app/services/compras/compras-api.service';

import type { PagarCompraResult } from
  'src/app/core/models/compras/pagar-compra.model';

import { GenerarCompraApiComponent } from
  '../modal/generar-compra-api/generar-compra-api.component';

import type { CrearCompraResult } from
  'src/app/core/models/compras/crear-compra.model';

import { AsociarCompraApiComponent } from
  '../modal/asociar-compra-api/asociar-compra-api.component';

import { inject as injectNotificaciones } from '@angular/core';
import { NotificacionesService } from 'src/app/core/notificaciones/notificaciones.service';
import { PagoFacturaApiComponent } from
  '../modal/pago-factura-api/pago-factura-api.component';

import type {
  PedidoHttp,
  CompraHttp,
  RegistrarAbonoHttpResult
} from 'src/app/core/models/http/http.model';

import { construirPedidosFila } from
  './mappers/pedido-fila.mapper';

import { obtenerLogoMetodoPago } from 'src/app/core/models/pagos/pago.constants';
import {
  crearFiltrosIniciales,
  TAMANOS_PAGINA_PEDIDOS
} from './models/pedidos-filtros.model';

import type {
  PedidosFiltros,
  PedidosResultadoTabla,
  FiltroEstadoPedido,
  ColumnaOrdenPedido,
  TamanoPaginaPedidos
} from './models/pedidos-filtros.model';

import {
  procesarTablaPedidos
} from './utils/pedidos-tabla.util';

import { calcularPedidosIndicadores } from './utils/pedidos-indicadores.util';
import type { PedidosIndicadores } from './models/pedidos-indicadores.model';

import { PedidosMonitorService } from './services/pedidos-monitor.service';
import type { PedidoFila } from './models/pedido-fila.model';

import {
  obtenerEstadoVisual
} from 'src/app/core/models/seguimiento/seguimiento-visual.constants';

/* eslint-disable @typescript-eslint/no-explicit-any */
// angular import
import { DecimalPipe } from '@angular/common';
import { Component, AfterViewInit, QueryList, ViewChildren, OnInit, TemplateRef, inject } from '@angular/core';
import { NgbAccordionModule, NgbDropdownConfig, NgbDropdownModule, NgbHighlight, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { Observable, of } from 'rxjs';
import { NgbdSortableHeader, SortEvent } from 'src/app/directives/sort-table.directive';
import { FilterableTable } from 'src/app/directives/sort/filterable-table';
import { ComprasService } from 'src/app/services/compras/compras.service';
import { PedidoStorageService } from 'src/app/services/pedidos/pedido-storage.service';
import { PedidosService } from 'src/app/services/pedidos/pedidos.service';

// project import
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { NgbDatepickerModule, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DetallePedidoComponent } from '../modal/detalle-pedido/detalle-pedido.component';
import { DetallePedidoApiComponent } from '../modal/detalle-pedido-api/detalle-pedido-api.component';
import { PagoFacturaComponent } from '../modal/pago-factura/pago-factura.component';
import { GenerarFacturaCompraComponent } from '../modal/generar-factura-compra/generar-factura-compra.component';
import { PagoCompraComponent } from '../modal/pago-compra/pago-compra.component';
import { ConsolidarCargaComponent } from '../modal/consolidar-carga/consolidar-carga.component';
import { GenerarNovedadComponent } from '../modal/generar-novedad/generar-novedad.component';


const compare = (v1: string | number, v2: string | number) => (v1 < v2 ? -1 : v1 > v2 ? 1 : 0);

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [SharedModule, NgbDropdownModule, NgbAccordionModule, NgbdSortableHeader, DecimalPipe, NgbHighlight, NgbdSortableHeader, NgbPaginationModule],
  providers: [NgbDropdownConfig, NgbAccordionModule, DecimalPipe, FilterableTable],
  templateUrl: './pedidos.component.html',
  styleUrls: ['./pedidos.component.scss']
})
export default class PedidosComponent {

  private readonly alertasConsolidadosApi =
    inject(ConsolidadosApiService);

  alertasRecepcionGC: AlertaRecepcionGC[] = [];

  alertasRecepcionCargando = false;
  alertasRecepcionError = '';
  alertasRecepcionConsultadas = false;

  mostrarAlertasRecepcion = false;

  private consultaAlertasGC = 0;

  cargarAlertasRecepcionGC(): void {

    const consulta = ++this.consultaAlertasGC;

    this.alertasRecepcionCargando = true;
    this.alertasRecepcionError = '';

    this.alertasConsolidadosApi
      .consultarAlertasRecepcionGC()
      .subscribe({

        next: resultado => {

          if (consulta !== this.consultaAlertasGC) return;

          this.alertasRecepcionGC = resultado.alertas;
          this.alertasRecepcionConsultadas = true;
          this.alertasRecepcionCargando = false;
        },

        error: error => {

          if (consulta !== this.consultaAlertasGC) return;

          this.alertasRecepcionCargando = false;

          this.alertasRecepcionError =
            error?.error?.message ??
            'No fue posible consultar las alertas de recepción.';
        }
      });
  }

  alertaRecepcionPedidoGC(
    pedidoId: string
  ): AlertaRecepcionGC | undefined {

    return this.alertasRecepcionGC.find(
      alerta => alerta.pedidoId === pedidoId
    );
  }

  alternarAlertasRecepcionGC(): void {

    this.mostrarAlertasRecepcion =
      !this.mostrarAlertasRecepcion;

    if (this.mostrarAlertasRecepcion) {
      this.cargarAlertasRecepcionGC();
    }
  }


  private readonly notificaciones = injectNotificaciones(NotificacionesService);


  readonly logoMetodoPago = obtenerLogoMetodoPago;

  @ViewChildren(NgbdSortableHeader)
  headers!: QueryList<NgbdSortableHeader>;

  private modalService = inject(NgbModal);

  peidosGeneralLbl = [{
    title: 'Fecha pedido'
  },
  {
    title: 'Producto',
    icon: 'icon-help-circle'
  },
  {
    title: '$ venta',
    icon: 'icon-help-circle'
  },
  {
    title: 'Cliente',
    icon: 'icon-help-circle'
  },
  {
    title: '$ compra',
    icon: 'icon-help-circle'
  },

  {
    title: 'F.compra',
    icon: 'icon-help-circle'
  },
  {
    title: 'F. Entrega',
    icon: 'icon-help-circle'
  },
  {
    title: 'Abono',
    icon: 'icon-help-circle'
  },
  {
    title: 'Saldo',
    icon: 'icon-help-circle'
  },
  {
    title: 'Estado',
    icon: 'icon-help-circle'
  }]
  pedidosLbl = [
    {
      title: 'ID'
    },
    {
      title: 'Fecha pedido'
    },
    {
      title: 'Producto',
      icon: 'icon-help-circle'
    },
    {
      title: '$ venta',
      icon: 'icon-help-circle'
    },
    {
      title: 'Cliente',
      icon: 'icon-help-circle'
    },
    {
      title: 'Compra',
      icon: 'icon-help-circle'
    }
  ];
  comprasLbl = [
    {
      title: 'ID'
    },
    {
      title: 'Fecha compra'
    }
    ,
    {
      title: 'Producto',
      icon: 'icon-help-circle'
    },
    {
      title: 'Provedor',
      icon: 'icon-help-circle'
    },
    {
      title: '$ compra',
      icon: 'icon-help-circle'
    },
    {
      title: 'Entrega inmediata',
      icon: 'icon-help-circle'
    }
  ];
  estadosCompraPedidos = [{ color: "bg-c-blue", name: "En camino a MED" }, { color: "bg-c-blue", name: "En camino USA" }, { color: "bg-c-purple", name: "Entregado a USA" }, { color: "bg-c-yellow", name: "Espera de despacho" }, { color: "bg-c-green", name: "Entregado cliente" }]

  comprasEntregaInmediata: any[] = []
  pedidosPendientes: any[] = []
  compraPendientes: any[] = []
  compraEntregaInmediata: any[] = []
  pedidosOriginal: any[] = []
  comprasGeneral: any[] = []

  pedidosSaldo = 0
  compraPendientesSaldo = 0
  saldoPedidosEntregados = 0

  total$!: Observable<number>;
  closeResult: any;

  pedidos$: Observable<any[]> = of([]);
  compras$: Observable<any[]> = of([]);

  cantidadDePedidos = 0

  searchTerm: string = '';
  sortColumn: string = '';
  sortDirection: string = '';


  private _searchTerm = '';
  estadoFiltrado : undefined | string


  constructor(public pedidoService: PedidosService, private comprasService: ComprasService, private pedidoStorageService: PedidoStorageService, public tableService: FilterableTable) {
    }


private readonly pedidosMonitor =
    inject(PedidosMonitorService);

  readonly estadoVisual = obtenerEstadoVisual;

  etiquetaAdquisicion(estado: string | null): string {
    switch (estado) {
      case 'COMPRADO':
        return 'Comprado';
      case 'PENDIENTE_COMPRA':
        return 'Pendiente de compra';
      default:
        return estado
          ? estado.replace(/_/g, ' ')
          : 'No disponible';
    }
  }

  filasMonitor: PedidoFila[] = [];

  get totalPedidosSinAsociar(): number {
    return this.filasMonitor.filter(
      fila => fila.estadoRelacionCompra === 'SIN_ASOCIAR'
    ).length;
  }


  private pedidosHttpMonitor: PedidoHttp[] = [];
  private comprasHttpMonitor: CompraHttp[] = [];

  readonly pagosPendientesVerificacion = new Set<string>();

  modalAbonoAbierto = false;
  mensajeAbonoMonitor: string | null = null;


  filtrosMonitor: PedidosFiltros =
    crearFiltrosIniciales();

  resultadoTabla: PedidosResultadoTabla =
    procesarTablaPedidos([], this.filtrosMonitor);

  readonly tamanosPaginaMonitor =
    TAMANOS_PAGINA_PEDIDOS;

  readonly filtrosEstadoMonitor: readonly {
    valor: FiltroEstadoPedido;
    nombre: string;
  }[] = [
    { valor: 'TODOS', nombre: 'Todos' },
    { valor: 'SIN_ASOCIAR', nombre: 'Sin asociar' },
    { valor: 'FALTA_COMPRAR', nombre: 'Falta comprar' },
    { valor: 'EN_CAMINO_USA', nombre: 'En camino USA' },
    { valor: 'ENTREGADO_USA', nombre: 'Entregado USA' },
    { valor: 'EN_CAMINO_MED', nombre: 'En camino a MED' },
    { valor: 'ESPERA_DESPACHO', nombre: 'Espera de despacho' },
    { valor: 'ENTREGADO_CLIENTE', nombre: 'Entregado cliente' },
    { valor: 'NOVEDAD', nombre: 'Novedad' },
    { valor: 'CANCELADO', nombre: 'Cancelado' }
  ];

  indicadoresMonitor: PedidosIndicadores | null = null;

  cargandoMonitor = false;
  errorMonitor: string | null = null;

  ngOnInit(): void {
    this.cargarEstadosAvanceLogistico();

    this.cargarMonitor();
  }


  actualizarTablaMonitor(): void {

    this.resultadoTabla = procesarTablaPedidos(
      this.filasMonitor,
      this.filtrosMonitor
    );

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      pagina: this.resultadoTabla.pagina
    };

  }

  cambiarBusquedaMonitor(busqueda: string): void {

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      busqueda,
      pagina: 1
    };

    this.actualizarTablaMonitor();

  }

  cambiarEstadoMonitor(
    estado: FiltroEstadoPedido
  ): void {

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      estado,
      pagina: 1
    };

    this.actualizarTablaMonitor();

  }

  cambiarOrdenMonitor(
    columna: ColumnaOrdenPedido
  ): void {

    const mismoOrden =
      this.filtrosMonitor.columnaOrden === columna;

    const direccion =
      mismoOrden &&
      this.filtrosMonitor.direccionOrden === 'asc'
        ? 'desc'
        : 'asc';

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      columnaOrden: columna,
      direccionOrden: direccion,
      pagina: 1
    };

    this.actualizarTablaMonitor();

  }

  cambiarPaginaMonitor(pagina: number): void {

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      pagina
    };

    this.actualizarTablaMonitor();

  }

  cambiarTamanoPaginaMonitor(
    valor: number | string
  ): void {

    const tamano = Number(valor);

    if (
      tamano !== 10 &&
      tamano !== 50 &&
      tamano !== 100
    ) {
      return;
    }

    this.filtrosMonitor = {
      ...this.filtrosMonitor,
      tamanoPagina: tamano as TamanoPaginaPedidos,
      pagina: 1
    };

    this.actualizarTablaMonitor();

  }

  limpiarFiltrosMonitor(): void {

    this.filtrosMonitor = crearFiltrosIniciales();

    this.actualizarTablaMonitor();

  }

  iconoOrdenMonitor(
    columna: ColumnaOrdenPedido
  ): string {

    if (
      this.filtrosMonitor.columnaOrden !== columna
    ) {
      return '↕';
    }

    return this.filtrosMonitor.direccionOrden === 'asc'
      ? '↑'
      : '↓';

  }


  private readonly alertasFinancierasApi =
    inject(PedidosAlertasFinancierasService);

  contactoPedido = { identificacion: '', celular: '', correo: '' };
  contactoCargando = false;
  contactoGuardando = false;
  contactoError = '';
  contactoDisponible = false;
  private consultaContacto = 0;

  abrirContactoPedido(pedido: PedidoHttp, plantilla: TemplateRef<unknown>): void {
    const consulta = ++this.consultaContacto;
    this.contactoPedido = { identificacion: '', celular: '', correo: '' };
    this.contactoDisponible = false;
    this.contactoCargando = true;
    this.contactoGuardando = false;
    this.contactoError = '';
    const modal = this.modalService.open(plantilla, { backdrop: 'static', beforeDismiss: () => !this.contactoGuardando });
    void modal.result.catch(() => undefined);
    this.pedidosApiFinanciero.obtenerPedido(String(pedido.alegraId), true).subscribe({
      next: ({ contactoCliente }) => {
        if (consulta !== this.consultaContacto) return;
        this.contactoCargando = false;
        if (!contactoCliente) {
          this.contactoError = 'No fue posible consultar el contacto vinculado en Alegra.';
          return;
        }
        this.contactoDisponible = true;
        this.contactoPedido = {
          identificacion: contactoCliente.identificacion ?? '',
          celular: contactoCliente.celular ?? '',
          correo: contactoCliente.correo ?? ''
        };
      },
      error: error => {
        if (consulta !== this.consultaContacto) return;
        this.contactoCargando = false;
        this.contactoError = error?.error?.message ?? 'No fue posible consultar el contacto en Alegra.';
      }
    });
  }

  guardarContactoPedido(pedido: PedidoHttp, cerrar: () => void): void {
    if (!this.contactoDisponible || this.contactoCargando || this.contactoGuardando) return;
    this.contactoGuardando = true;
    this.contactoError = '';
    this.pedidosApiFinanciero.actualizarContacto(String(pedido.alegraId), this.contactoPedido).subscribe({
      next: resultado => {
        this.contactoGuardando = false;
        this.notificaciones.mostrar({
          tipo: resultado.pendiente ? 'advertencia' : 'exito',
          titulo: 'Datos del cliente',
          mensaje: resultado.message
        });
        cerrar();
        this.cargarMonitor(true);
      },
      error: error => {
        this.contactoGuardando = false;
        this.contactoError = error?.error?.message ?? 'No fue posible guardar los datos.';
        this.notificaciones.mostrar({ tipo: 'error', titulo: 'Datos del cliente', mensaje: this.contactoError });
      }
    });
  }

  private readonly pedidosApiFinanciero =
    inject(PedidosApiFinanciero);

  alertasFinancieras: AlertasFinancierasResultado | null = null;

  mostrarEntregadosConSaldo = false;
  cargandoAlertasFinancieras = false;
  cargandoPagoFinanciero = false;
  errorAlertasFinancieras: string | null = null;

  private solicitudFinanciera = 0;

  consultarAlertasFinancieras(): void {

    const solicitud = ++this.solicitudFinanciera;

    this.cargandoAlertasFinancieras = true;
    this.errorAlertasFinancieras = null;

    this.alertasFinancierasApi.consultar().subscribe({

      next: resultado => {

        if (solicitud !== this.solicitudFinanciera) return;

        this.alertasFinancieras = resultado;
        this.cargandoAlertasFinancieras = false;

      },

      error: () => {

        if (solicitud !== this.solicitudFinanciera) return;

        this.errorAlertasFinancieras =
          'No fue posible consultar los pedidos entregados con saldo.';

        this.cargandoAlertasFinancieras = false;

      }

    });
  }

  alternarEntregadosConSaldo(): void {

    this.mostrarSaldosVencidos = false;

    this.mostrarAlertasRecepcion = false;

    this.mostrarEntregadosConSaldo =
      !this.mostrarEntregadosConSaldo;

    if (this.mostrarEntregadosConSaldo) {
      this.consultarAlertasFinancieras();
    }

  }

  abonarPedidoEntregado(alerta: Pick<AlertaFinancieraPedido, 'pedidoId'>): void {

    if (
      this.cargandoPagoFinanciero ||
      this.modalAbonoAbierto ||
      this.cargandoMonitor
    ) return;

    this.cargandoPagoFinanciero = true;

    this.pedidosApiFinanciero
      .obtenerPedido(alerta.pedidoId)
      .subscribe({

        next: pedido => {

          this.cargandoPagoFinanciero = false;

          if (!this.puedeAbonarMonitor(pedido)) {

            this.consultarAlertasFinancieras();

            this.errorAlertasFinancieras =
              'El pedido no tiene un saldo disponible para abonar.';

            return;
          }

          this.registrarAbonoMonitor(pedido);

        },

        error: () => {

          this.cargandoPagoFinanciero = false;

          this.errorAlertasFinancieras =
            'No fue posible consultar el pedido.';

        }

      });
  }


  saldosVencidos: SaldosVencidosResultado | null = null;

  mostrarSaldosVencidos = false;

  cargandoSaldosVencidos = false;

  errorSaldosVencidos: string | null = null;

  private solicitudSaldosVencidos = 0;

  consultarSaldosVencidos(): void {

    const solicitud = ++this.solicitudSaldosVencidos;

    this.cargandoSaldosVencidos = true;
    this.errorSaldosVencidos = null;

    this.alertasFinancierasApi
      .consultarSaldosVencidos()
      .subscribe({

        next: resultado => {

          if (solicitud !== this.solicitudSaldosVencidos) return;

          this.saldosVencidos = resultado;
          this.cargandoSaldosVencidos = false;

        },

        error: () => {

          if (solicitud !== this.solicitudSaldosVencidos) return;

          this.errorSaldosVencidos =
            'No fue posible consultar los saldos vencidos.';

          this.cargandoSaldosVencidos = false;

        }

      });

  }

  alternarSaldosVencidos(): void {

    this.mostrarAlertasRecepcion = false;
    this.mostrarEntregadosConSaldo = false;

    this.mostrarSaldosVencidos =
      !this.mostrarSaldosVencidos;

    if (this.mostrarSaldosVencidos) {
      this.consultarSaldosVencidos();
    }

  }

  formatearFechaVencimiento(fecha: string): string {

    return fecha
      ? fecha.split('-').reverse().join('/')
      : '—';

  }


  modalNovedadAbierto = false;


  puedeGenerarNovedadMonitor(fila: PedidoFila): boolean {

    const compra = fila.compra;

    return Boolean(

      compra &&

      fila.estadoRelacionCompra === 'ASOCIADA' &&

      !fila.consolidadoId &&

      compra.seguimiento.estado ===
        fila.estadoSeguimiento &&

      (
        (
          fila.estadoSeguimiento === 'PENDIENTE' &&
          fila.estadoAdquisicion === 'PENDIENTE_COMPRA'
        ) ||
        (
          fila.estadoSeguimiento === 'EN_CAMINO_USA' &&
          fila.estadoAdquisicion === 'COMPRADO'
        )
      ) &&

      !this.modalNovedadAbierto

    );

  }

  generarNovedadMonitor(fila: PedidoFila): void {

    if (!this.puedeGenerarNovedadMonitor(fila)) return;

    this.modalNovedadAbierto = true;

    const modal = this.modalService.open(
      GenerarNovedadApiComponent,
      {
        size: 'lg',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        keyboard: false
      }
    );

    const componente: GenerarNovedadApiComponent =
      modal.componentInstance;

    componente.fila = fila;

    modal.result.then(

      resultado => {

        this.modalNovedadAbierto = false;

        if (resultado?.id) {

          this.cargarMonitor();

          this.notificaciones.mostrar({

            tipo: 'exito',

            titulo: 'Novedad registrada',

            mensaje: 'Pedido #' + fila.id

          });

        }

      },

      () => {
        this.modalNovedadAbierto = false;
      }

    );

  }


  creditosActivosMonitor(pedido: PedidoHttp) {

    return (pedido.creditosAplicados ?? [])
      .filter(credito => credito.contabilizado);

  }

  private readonly httpSyncPedidos = injectSyncPedidos(HttpSyncPedidos);
  sincronizandoPedidos = false;

  async actualizarPedidosDesdeAlegra(): Promise<void> {
    if (this.sincronizandoPedidos || this.cargandoMonitor) return;

    if (entornoSyncPedidos.useEmulators && !entornoSyncPedidos.production) {
      this.cargarMonitor(true);
      return;
    }

    this.sincronizandoPedidos = true;
    try {
      const respuesta = await respuestaSyncPedidos(this.httpSyncPedidos.post<{
        success: boolean;
        data?: { estado: string; mensaje?: string };
        message?: string;
      }>(entornoSyncPedidos.apiBaseUrl + '/sincronizacion/ejecutar',
        { alcance: 'recientes', forzar: true }));

      const estado = respuesta.data?.estado;
      const completada = respuesta.success && estado === 'COMPLETADA';
      if (completada || estado === 'PARCIAL') this.cargarMonitor(true);

      this.notificaciones.mostrar({
        tipo: completada ? 'exito' : 'advertencia',
        titulo: completada ? 'Pedidos sincronizados' : 'Sincronización de pedidos',
        mensaje: respuesta.data?.mensaje || respuesta.message || 'Revisa el resultado de la sincronización.'
      });
    } catch (error) {
      const mensaje = error instanceof ErrorSyncPedidos
        ? error.error?.data?.mensaje ?? error.error?.message : null;
      this.notificaciones.mostrar({
        tipo: 'advertencia',
        titulo: 'Sincronización sin confirmar',
        mensaje: typeof mensaje === 'string' ? mensaje : 'No se pudo completar la solicitud.'
      });
    } finally {
      this.sincronizandoPedidos = false;
    }
  }

  cargarMonitor(conservarIndicadores = false): void {

    if (this.cargandoMonitor || this.modalAbonoAbierto) {
      return;
    }

    this.cargandoMonitor = true;
    this.errorMonitor = null;
    if (!conservarIndicadores) this.indicadoresMonitor = null;

    this.cargarAlertasRecepcionGC();

    this.consultarAlertasFinancieras();

    this.consultarSaldosVencidos();

    this.pedidosMonitor.cargarMonitor().subscribe({

      next: ({ pedidos, compras, filas }) => {
        this.pedidosHttpMonitor = pedidos;
        this.comprasHttpMonitor = compras;
        this.filasMonitor = filas;

        this.actualizarTablaMonitor();

        this.indicadoresMonitor =
          calcularPedidosIndicadores(filas);
        this.cargandoMonitor = false;
      },

      error: () => {
        this.errorMonitor =
          'No fue posible cargar los pedidos. Intenta nuevamente.';

        this.cargandoMonitor = false;
      }

    });

  }


  obtenerPedidos() {
    this.pedidoService.GetPedidos().subscribe(pedidos => {
      const pedidosProcesados = pedidos.map(x => {
        let pedidosPorEntregar = pedidos.filter(p => x.pedido.client.id === p.pedido.client.id && p.trackingCompra !== "Entregado cliente")
        if (x.color === "bg-c-red") {
            x.color = "bg-c-red color-white"
            x.colorText = "color-white"
        }
        return {
          ...x,
          clienteNombre: x.pedido.client.name,
          producto: x.pedido?.items[0].name,
          valorCompra: x.compraData ? x.compraData.valor : 0,
          saldoCompra: x.compraData ? x.compraData.saldo : 0,
          origenCliente: x.pedido.client.name.includes('/') ? "Instagram" : "Whatsapp",
          pago: x.pago ? [...x.pago] : [],
          pedidosPorEntregar: pedidosPorEntregar,
          totalPedidosPorEntregar: pedidosPorEntregar.length,
          color: !x.cancelado ? x.color : "cancelado"
        };
      });

      this.pedidosOriginal = pedidosProcesados;
      this.actualizarTabla();

      this.cantidadDePedidos = pedidos.length;

      // Totales
      this.pedidosSaldo = pedidos.reduce((acc, x) => acc + (Number(x.pedido?.balance) || 0), 0);
      this.compraPendientesSaldo = pedidos.reduce((acc, x) => acc + (x.compraData?.compra?.balance || 0), 0);
      this.pedidosPendientes = pedidos.filter(pedido => !pedido.compra && !pedido.cancelado && !(pedido.pedido.status === 'closed' && !pedido.cancelado && pedido.pago.length === 0))



      this.saldoPedidosEntregados = pedidos
        .filter(x => x.trackingCompra === "Entregado cliente" && x.pedido?.balance)
        .reduce((acc, x) => acc + Number(x.pedido.balance), 0);

      if(this.estadoFiltrado){
        this.filtrar(this.estadoFiltrado)
      }
    });

  }

  obtenerCompras() {
    this.compras$ = this.comprasService.GetCompras();
    this.compras$.subscribe(compras => {
      this.comprasGeneral = compras.map(c => ({
        ...c,
        entregaInmediata: c.entregaInmediata || false
      }));

      this.compraPendientes = this.comprasGeneral.filter(compra => !compra.pedido && compra.compra.termsConditions !== "ENTREGA INMEDIATA" && !compra.entregaInmediata && !compra.cancelado &&
        !(compra.compra.payments.length === 0 && compra.compra.status === 'closed' && compra.compra.balance !== 0))
      this.compraEntregaInmediata = this.comprasGeneral.filter(compra => compra.entregaInmediata)

    })
  }

  asignarCompra(optionCompra: any, pedidoId: string) {
    let productoPedido = this.pedidosOriginal.find(p => p.id === pedidoId)?.pedido.items[0].name;
    let productoCompra = this.compraPendientes.find(c => c.id === optionCompra.value)?.compra.purchases.items[0].name;

    if (productoPedido !== productoCompra) {
      alert("El producto del pedido y la compra no coinciden")
      return;
    }
    this.pedidoService.asignarCompra(optionCompra.value, pedidoId).subscribe({
      next: (data: any) => {
        //this.obtenerCompras()
      },
      error: (error: any) => {
      },
    });

  }

  cambiarEstadoCompraApi(estado: string, idFactura: string, index: number) {

    this.pedidoService.cambiarEstadoCompra(estado, idFactura).subscribe({
      next: (data: any) => {
      },
      error: (error) => {
      },
    });
  }

  cambiarEstadoCompra(estado: string, idFactura: string, index: number) {
    const pedido = this.pedidosOriginal.find(p => p.id === idFactura);
    if (!pedido) return;
    if (pedido.novedades?.length) {
      const novedades = pedido.novedades.map((n: any) => n.novedad).join(', ');
      if (!confirm('El pedido tiene las siguientes novedades: ' + novedades)) return;
    }
    this.cambiarEstadoCompraApi(estado, idFactura, index);
  }

  obtenerColor(tracking: string) {
    const color = this.estadosCompraPedidos.find((x: { name: any; }) => x.name === tracking)?.color
    if (color) {
      return color
    } else {
      return "bg-c-red color-white"
    }
  }

  filtrar(estado: string) {
    // Ejemplo: filtrar por estadoCompra
    const datosFiltrados = this.pedidosOriginal.filter(p => p.estadoCompra === estado || p.trackingCompra === estado);
    this.estadoFiltrado = estado
    this.pedidos$ = of(datosFiltrados);
  }


  pagarSaldoFacturaCompra(pedido: { id: any; compraData: { id: any, saldo: any }; }) {

    const modal = this.modalService.open(PagoCompraComponent, { ariaLabelledBy: 'modal-basic-title' })
    modal.componentInstance.pedido = pedido
  }
  refrescarPedido() {

  }

  pagarFactura(pedido: any, index: number) {
    const modal = this.modalService.open(PagoFacturaComponent, { ariaLabelledBy: 'modal-basic-title' })
    modal.componentInstance.pedido = pedido

    modal.result.then(
      (data) => {
      },
      (reason) => {
      }
    );
  }

  generarFacturaCompra(pedido: any) {
    const modal = this.modalService.open(GenerarFacturaCompraComponent, { ariaLabelledBy: 'modal-basic-title' })
    modal.componentInstance.pedido = pedido
  }



  nombreProductoMonitor(producto: string): string {
    const indice = producto.lastIndexOf('/');

    if (indice < 0 || !producto.slice(indice + 1).trim()) {
      return producto;
    }

    return producto.slice(0, indice).trimEnd();
  }

  tallaProductoMonitor(producto: string): string {
    const indice = producto.lastIndexOf('/');

    return indice < 0
      ? ''
      : producto.slice(indice + 1).trim();
  }

  puedeAbonarMonitor(pedido: PedidoHttp): boolean {
    return (
      pedido.factura.estado === 'open' &&
      Number.isFinite(pedido.factura.saldo) &&
      pedido.factura.saldo > 0 &&
      !this.pagosPendientesVerificacion.has(pedido.alegraId) &&
      !this.modalAbonoAbierto &&
      !this.cargandoMonitor
    );
  }

  abrirRotuloPedido(plantilla: import('@angular/core').TemplateRef<unknown>): void {
    this.modalService.open(plantilla, {
      centered: true,
      ariaLabelledBy: 'titulo-rotulo-pedido'
    });
  }

  saldoParaRotuloPedido(saldo: number | string | null | undefined): string {
    if (saldo === null || saldo === undefined || saldo === '') return 'No disponible';

    const valor = Number(saldo);
    return Number.isFinite(valor)
      ? new Intl.NumberFormat('es-CO', {
          style: 'currency',
          currency: 'COP',
          maximumFractionDigits: 0
        }).format(valor)
      : 'No disponible';
  }

  fechaLlegadaRotulo(pedido: PedidoHttp): string | null {
    const valor: unknown = pedido.seguimiento?.fechas?.esperaDespacho;
    let fecha: Date;

    if (typeof valor === 'string' && valor) {
      fecha = new Date(valor);
    } else if (valor && typeof valor === 'object') {
      const timestamp = valor as { seconds?: number; _seconds?: number };
      const segundos = timestamp.seconds ?? timestamp._seconds;
      if (typeof segundos !== 'number') return null;
      fecha = new Date(segundos * 1000);
    } else {
      return null;
    }

    return Number.isFinite(fecha.getTime())
      ? new Intl.DateTimeFormat('es-CO', {
          timeZone: 'America/Bogota',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        }).format(fecha)
      : null;
  }

  registrarAbonoMonitor(pedido: PedidoHttp): void {

    if (!this.puedeAbonarMonitor(pedido)) {
      return;
    }

    const pedidoId = pedido.alegraId;

    this.modalAbonoAbierto = true;
    this.mensajeAbonoMonitor = null;

    const modal = this.modalService.open(
      PagoFacturaApiComponent,
      {
        size: 'lg',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        keyboard: false,
        ariaLabelledBy: 'pago-factura-api-title'
      }
    );

    const componente: PagoFacturaApiComponent =
      modal.componentInstance;

    componente.pedidoId = pedidoId;

    modal.result.then(
      (resultado: RegistrarAbonoHttpResult | {
        aplicacionId: string;
        pedidoId: string;
        valor: number;
      }) => {
        if (resultado && 'aplicacionId' in resultado) {
          this.modalAbonoAbierto = false;
          this.cargarMonitor();
          this.notificaciones.mostrar({
            tipo: 'exito',
            titulo: 'Saldo a favor aplicado',
            mensaje: 'Pedido #' + resultado.pedidoId,
            valor: resultado.valor,
            simulado: true
          });
          return;
        }

        this.modalAbonoAbierto = false;

        if (
          !resultado?.pagoId ||
          resultado.pedidoId !== pedidoId ||
          resultado.pedido?.alegraId !== pedidoId
        ) {
          this.marcarPagoPendienteVerificacion(pedidoId);
          return;
        }

        try {
          this.consultarAlertasFinancieras();
          this.consultarSaldosVencidos();
          this.actualizarPedidoAbonadoMonitor(resultado.pedido);
        } catch {
          this.marcarPagoPendienteVerificacion(pedidoId);
          return;
        }

        this.mensajeAbonoMonitor =
          resultado.simulado
            ? 'Abono simulado registrado correctamente.'
            : 'Abono registrado correctamente.';

        this.notificaciones.mostrar({
          tipo: 'exito',
          titulo: 'Abono registrado correctamente',
          mensaje: 'Pedido #' + pedidoId,
          valor: resultado.valorPagado,
          simulado: resultado.simulado
        });
      },
      (motivo: unknown) => {
        if (motivo === 'SALDO_REQUIERE_VERIFICACION') {
          this.modalAbonoAbierto = false;
          this.cargarMonitor();
          this.marcarPagoPendienteVerificacion(pedidoId);
          return;
        }


        this.modalAbonoAbierto = false;

        if (motivo === 'PAGO_REQUIERE_VERIFICACION') {
          this.marcarPagoPendienteVerificacion(pedidoId);
        }
      }
    );
  }

  private marcarPagoPendienteVerificacion(
    pedidoId: string
  ): void {

    this.pagosPendientesVerificacion.add(pedidoId);

    this.mensajeAbonoMonitor =
      'El pago del pedido #' + pedidoId +
      ' requiere verificacion. No registres nuevamente el abono.';

    this.notificaciones.mostrar({
      tipo: 'advertencia',
      titulo: 'Pago requiere verificacion',
      mensaje: this.mensajeAbonoMonitor
    });
  }

  private actualizarPedidoAbonadoMonitor(
    pedido: PedidoHttp
  ): void {

    const existe = this.pedidosHttpMonitor.some(
      actual => actual.alegraId === pedido.alegraId
    );

    if (!existe) {
      // El pedido puede pertenecer al listado financiero global.
      // Su pago ya fue confirmado por el backend.
      return;
    }

    const pedidosActualizados = this.pedidosHttpMonitor.map(
      actual => actual.alegraId === pedido.alegraId
        ? pedido
        : actual
    );

    const filasActualizadas = construirPedidosFila(
      pedidosActualizados,
      this.comprasHttpMonitor
    );

    const indicadoresActualizados =
      calcularPedidosIndicadores(filasActualizadas);

    this.pedidosHttpMonitor = pedidosActualizados;
    this.filasMonitor = filasActualizadas;
    this.indicadoresMonitor = indicadoresActualizados;

    this.actualizarTablaMonitor();
  }

  modalAsociacionAbierto = false;

  puedeAbrirAsociacionMonitor(fila: PedidoFila): boolean {

    const estadosAnulados = [
      'void',
      'voided',
      'cancelled',
      'canceled',
      'anulada',
      'anulado'
    ];

    return (
      fila.estadoRelacionCompra === 'SIN_ASOCIAR' &&
      fila.pedido.compraId == null &&
      fila.pedido.seguimiento.estado !== 'CANCELADO' &&
      !estadosAnulados.includes(
        fila.pedido.factura.estado.toLowerCase().trim()
      ) &&
      !this.modalAsociacionAbierto &&
      !this.modalAbonoAbierto &&
      !this.cargandoMonitor
    );
  }

  abrirAsociacionMonitor(fila: PedidoFila): void {

    if (!this.puedeAbrirAsociacionMonitor(fila)) {
      return;
    }

    this.modalAsociacionAbierto = true;

    const modal = this.modalService.open(
      AsociarCompraApiComponent,
      {
        size: 'xl',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        keyboard: false,
        ariaLabelledBy: 'asociar-compra-api-title'
      }
    );

    const componente: AsociarCompraApiComponent =
      modal.componentInstance;

    componente.pedidoId = fila.pedido.alegraId;

    modal.result.then(
      (resultado: unknown) => {
        this.modalAsociacionAbierto = false;
        if (resultado === 'asociada') this.cargarMonitor();
      },
      () => {
        this.modalAsociacionAbierto = false;
      }
    );
  }

  modalGenerarCompraAbierto = false;

  readonly comprasPendientesVerificacion = new Set<string>();

  puedeGenerarCompraMonitor(fila: PedidoFila): boolean {

    return (
      this.puedeAbrirAsociacionMonitor(fila) &&
      !this.modalGenerarCompraAbierto &&
      !this.comprasPendientesVerificacion.has(fila.id) &&
      ![
        'CANCELADO',
        'NOVEDAD',
        'ENTREGADO_CLIENTE'
      ].includes(fila.estadoSeguimiento) &&
      !!fila.pedido.factura.productoId
    );
  }


  modalRealizarCompraAbierto = false;

  private readonly comprasApi = inject(ComprasApiService);
  readonly comprasReabriendo = new Set<string>();

  puedeReabrirCompraMonitor(fila: PedidoFila): boolean {
    const compra = fila.compra;
    return Boolean(
      compra &&
      fila.estadoRelacionCompra === 'ASOCIADA' &&
      compra.estadoAdquisicion === 'PENDIENTE_COMPRA' &&
      compra.factura.estado === 'open' &&
      compra.factura.saldo > 0 &&
      !fila.consolidadoId &&
      !compra.consolidadoId &&
      ['EN_CAMINO_USA', 'ENTREGADO_USA', 'EN_CAMINO_MED'].includes(fila.estadoSeguimiento)
    );
  }

  async reabrirCompraMonitor(fila: PedidoFila): Promise<void> {
    const compra = fila.compra;
    if (!compra || !this.puedeReabrirCompraMonitor(fila) ||
        this.comprasReabriendo.has(compra.alegraId)) return;

    if (!confirm('¿Reabrir la compra? Se reiniciará el seguimiento del pedido y podrás realizar la compra.')) return;

    this.comprasReabriendo.add(compra.alegraId);
    try {
      await respuestaSyncPedidos(
        this.comprasApi.reabrirCompra(compra.alegraId, fila.pedido.alegraId)
      );
      this.notificaciones.mostrar({
        tipo: 'exito',
        titulo: 'Compra reabierta',
        mensaje: 'El pedido está pendiente. Ya puedes realizar la compra.'
      });
      this.cargarMonitor();
    } catch (error) {
      this.notificaciones.mostrar({
        tipo: 'error',
        titulo: 'No se pudo reabrir la compra',
        mensaje: error instanceof ErrorSyncPedidos && typeof error.error?.message === 'string'
          ? error.error.message
          : 'Inténtalo de nuevo.'
      });
    } finally {
      this.comprasReabriendo.delete(compra.alegraId);
    }
  }

  puedeRealizarCompraMonitor(fila: PedidoFila): boolean {

    const compra = fila.compra;

    return Boolean(
      compra &&
      fila.estadoRelacionCompra === 'ASOCIADA' &&
      compra.estadoAdquisicion === 'PENDIENTE_COMPRA' &&
      compra.factura.estado === 'open' &&
      compra.factura.saldo > 0 &&
      fila.estadoSeguimiento === 'PENDIENTE' &&
      !this.modalRealizarCompraAbierto
    );
  }

  realizarCompraMonitor(fila: PedidoFila): void {

    if (!this.puedeRealizarCompraMonitor(fila)) return;

    const compra = fila.compra;

    if (!compra) return;

    this.modalRealizarCompraAbierto = true;

    const modal = this.modalService.open(
      RealizarCompraApiComponent,
      {
        size: 'lg',
        centered: true,
        backdrop: 'static',
        keyboard: false
      }
    );

    const componente: RealizarCompraApiComponent =
      modal.componentInstance;

    componente.compra = compra;
    componente.pedidoId = fila.id;

    modal.result.then(

      (resultado: PagarCompraResult) => {

        this.modalRealizarCompraAbierto = false;

        this.notificaciones.mostrar({
          tipo: 'exito',
          titulo: resultado.yaPagada
            ? 'Compra ya pagada'
            : resultado.simulado
              ? 'Compra simulada realizada'
              : 'Compra realizada correctamente',
          mensaje: resultado.logistica.estado === 'EN_CAMINO_MED'
            ? 'Pedido en camino a MED'
            : resultado.logistica.estado === 'EN_CAMINO_USA'
              ? 'Pedido en camino USA'
              : resultado.mensaje,
          simulado: resultado.simulado
        });

        this.cargarMonitor();

      },

      (motivo: unknown) => {

        this.modalRealizarCompraAbierto = false;

        if (motivo === 'PAGO_REQUIERE_VERIFICACION') {
          this.notificaciones.mostrar({
            tipo: 'advertencia',
            titulo: 'Pago requiere verificacion',
            mensaje: 'Consulta el estado de la factura antes de pagar nuevamente.'
          });

          this.cargarMonitor();
        }
      }
    );
  }


  private readonly avanceLogisticoApi =
    inject(AvanceLogisticoApiService);

  estadosAvanceLogistico: EstadoAvanceHttp[] = [];

  modalAvanceLogisticoAbierto = false;

  cargarEstadosAvanceLogistico(): void {

    this.avanceLogisticoApi.obtenerEstados().subscribe({

      next: estados => {
        this.estadosAvanceLogistico = estados;
      },

      error: () => {
        this.estadosAvanceLogistico = [];

        this.notificaciones.mostrar({
          tipo: 'advertencia',
          titulo: 'Seguimiento no disponible',
          mensaje: 'No se pudo consultar el catálogo de estados.'
        });
      }
    });
  }

  obtenerAvanceMonitor(
    fila: PedidoFila
  ): EstadoAvanceHttp | null {

    const compra = fila.compra;

    if (
      !compra ||
      compra.estadoAdquisicion !== 'COMPRADO' ||
      compra.factura.saldo !== 0 ||
      fila.estadoRelacionCompra !== 'ASOCIADA' ||
      compra.seguimiento.estado !== fila.pedido.seguimiento.estado ||
      this.modalAvanceLogisticoAbierto
    ) return null;

    const actual = this.estadosAvanceLogistico.find(
      estado => estado.estado === fila.estadoSeguimiento
    );

    return this.estadosAvanceLogistico.find(
      estado => estado.estado === actual?.siguienteManual
    ) ?? null;
  }

  etiquetaAvanceLogistico(destino: EstadoAvanceHttp): string {

    switch (destino.estado) {

      case 'ENTREGADO_USA':
        return 'Recibir en USA';

      case 'ESPERA_DESPACHO':
        return 'Recibir en bodega';

      case 'ENTREGADO_CLIENTE':
        return 'Entregar cliente';

      default:
        return destino.nombre;
    }
  }

  avanzarLogisticaMonitor(
    fila: PedidoFila,
    destino: EstadoAvanceHttp
  ): void {

    if (
      this.obtenerAvanceMonitor(fila)?.estado !== destino.estado
    ) return;

    this.modalAvanceLogisticoAbierto = true;

    const modal = this.modalService.open(
      AvanceLogisticoApiComponent,
      {
        size: 'lg',
        centered: true,
        backdrop: 'static',
        keyboard: false,
        ariaLabelledBy: 'avance-logistico-title'
      }
    );

    const componente: AvanceLogisticoApiComponent =
      modal.componentInstance;

    componente.fila = fila;
    componente.destino = destino;

    modal.result.then(

      (resultado: AvanceLogisticoResult) => {

        this.modalAvanceLogisticoAbierto = false;

        this.notificaciones.mostrar({
          tipo: 'exito',
          titulo: 'Seguimiento actualizado',
          mensaje: destino.nombre
        });

        this.cargarMonitor();
      },

      (motivo: unknown) => {

        this.modalAvanceLogisticoAbierto = false;

        if (motivo === 'ACTUALIZAR_MONITOR') {
          this.cargarMonitor();
        }
      }
    );
  }

  generarCompraMonitor(fila: PedidoFila): void {

    if (!this.puedeGenerarCompraMonitor(fila)) return;

    this.modalGenerarCompraAbierto = true;

    const modal = this.modalService.open(
      GenerarCompraApiComponent,
      {
        size: 'lg',
        centered: true,
        backdrop: 'static',
        keyboard: false,
        ariaLabelledBy: 'generar-compra-api-title'
      }
    );

    const componente: GenerarCompraApiComponent =
      modal.componentInstance;

    componente.pedido = fila.pedido;

    modal.result.then(
      (resultado: CrearCompraResult) => {

        this.modalGenerarCompraAbierto = false;

        this.comprasPendientesVerificacion.add(fila.id);

        this.notificaciones.mostrar({
          tipo: 'exito',
          titulo: resultado.simulado
            ? 'Factura simulada generada'
            : 'Factura de compra generada',
          mensaje: 'Compra #' + resultado.compraId,
          simulado: resultado.simulado
        });

        this.cargarMonitor();

      },
      (motivo: unknown) => {

        this.modalGenerarCompraAbierto = false;

        if (motivo === 'COMPRA_REQUIERE_VERIFICACION') {

          this.comprasPendientesVerificacion.add(fila.id);

          this.notificaciones.mostrar({
            tipo: 'advertencia',
            titulo: 'Compra requiere verificacion',
            mensaje: 'No generes otra factura para el pedido #' + fila.id
          });

          this.cargarMonitor();
        }
      }
    );
  }

  devolucionPendienteMonitor(pedido: PedidoHttp): number {
    const vistas = new Set<string>();
    let centavos = 0;

    for (const nota of pedido.notasCreditoOrigen ?? []) {
      const valor = nota.valorPendienteDevolucion ?? 0;
      if (
        vistas.has(nota.notaCreditoId) ||
        !['open', 'closed', 'active'].includes(nota.estado.trim().toLowerCase()) ||
        !Number.isFinite(valor) ||
        valor <= 0
      ) continue;

      vistas.add(nota.notaCreditoId);
      centavos += Math.round(valor * 100);
    }

    return centavos / 100;
  }

  saldoAFavorOrigenMonitor(pedido: PedidoHttp): number {

    const vistas = new Set<string>();

    return (pedido.notasCreditoOrigen ?? [])
      .reduce((total, nota) => {

        if (vistas.has(nota.notaCreditoId)) {
          return total;
        }

        vistas.add(nota.notaCreditoId);

        const disponible =
          nota.saldoDisponibleIndividual ?? 0;

        return Number.isFinite(disponible) &&
          disponible > 0

          ? total + Math.round(disponible * 100)

          : total;

      }, 0) / 100;

  }

  saldoTrasladadoOrigenMonitor(pedido: PedidoHttp): number {

    return (pedido.notasCreditoOrigen ?? [])
      .reduce(
        (total, nota) =>
          total + (nota.valorTrasladado ?? 0),
        0
      );

  }

  verDetallePedidoMonitor(pedidoId: string): void {

    if (!pedidoId?.trim()) {
      return;
    }

    const modal = this.modalService.open(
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
      modal.componentInstance;

    componente.pedidoId = pedidoId;

    componente.onConsolidadoActualizado = () => {
      this.cargarMonitor();
    };


    componente.pedidosMonitor = this.filasMonitor.map(
      fila => fila.pedido
    );
    componente.pedidosFaltaComprar = new Set(
      this.filasMonitor
        .filter(fila => fila.estadoAdquisicion === 'PENDIENTE_COMPRA')
        .map(fila => fila.id)
    );

  }

  verDetallePedido(pedido: any) {
    const modal = this.modalService.open(DetallePedidoComponent, { size: 'lg', backdrop: 'static', ariaLabelledBy: 'modal-basic-title' })
    modal.componentInstance.pedido = pedido
  }

  getDismissReason(reason: any) {
    throw new Error('Method not implemented.');
  }

  generarNovedad(pedido: any) {
    const modal = this.modalService.open(GenerarNovedadComponent, { ariaLabelledBy: 'modal-basic-title' })
    modal.componentInstance.pedido = pedido
  }

  cancelarPedido(pedido: any) {
    this.pedidoService.cancelarPedido({ id: pedido.id, compra: pedido.compra }).subscribe({
      next: (data: any) => {
      },
      error: (error) => {
      },
    });
  }

  cancelarCompra(compra: any) {
    this.pedidoService.cancelarCompra({ compraId: compra.id }).subscribe({
      next: (data: any) => {
      },
      error: (error) => {
      },
    });
  }

  actualizarTabla() {
    let datos = [...this.pedidosOriginal];

    // Filtro
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      datos = datos.filter(p =>
        p.clienteNombre?.toLowerCase().includes(term) ||
        p.producto?.toLowerCase().includes(term)
      );
    }
    // Ordenamiento
    if (this.sortColumn && this.sortDirection) {
      datos.sort((a, b) => {
        const res = compare(a[this.sortColumn], b[this.sortColumn]);
        return this.sortDirection === 'asc' ? res : -res;
      });
    }

    this.pedidos$ = of(datos);
  }

  onSort({ column, direction }: SortEvent) {
    this.headers.forEach((header) => {
      if (header.sortable !== column) header.direction = '';
    });

    this.sortColumn = column;
    this.sortDirection = direction;
    this.actualizarTabla();
  }

  onSearchChange(value: string) {
    this.searchTerm = value;
    this.actualizarTabla();
  }


  consolidarCarga() {
    const modal = this.modalService.open(ConsolidarCargaComponent, { size: 'lg', backdrop: 'static', ariaLabelledBy: 'modal-basic-title' })
  }

  asignarComoEntregainmediata(compra: any, event: any) {
    const isChecked = event.target.checked;

    this.comprasService.asignarComoEntregainmediata(compra.id, isChecked).subscribe({
      next: (data: any) => {
      },
      error: (error: any) => {
      },
    });
  }

  habilitarVentaEntregaInmediata(compra: any) {
    this.comprasService.habilitarVentaEntregaInmediata(compra.id).subscribe(resp => {
      if (resp && resp.success) {
        alert("Venta habilitada correctamente")
      } else {
        alert("Error al habilitar la venta")
      }
    })
  }
}
