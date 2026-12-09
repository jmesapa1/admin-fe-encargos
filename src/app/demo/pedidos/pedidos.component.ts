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

  cargarMonitor(): void {

    if (this.cargandoMonitor || this.modalAbonoAbierto) {
      return;
    }

    this.cargandoMonitor = true;
    this.errorMonitor = null;
    this.indicadoresMonitor = null;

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
      (resultado: RegistrarAbonoHttpResult) => {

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
      throw new Error('Pedido no encontrado en el monitor');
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
    componente.pedidosMonitor = this.filasMonitor.map(
      fila => fila.pedido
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
