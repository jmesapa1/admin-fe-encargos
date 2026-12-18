import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DetallePedidoApiComponent } from '../modal/detalle-pedido-api/detalle-pedido-api.component';
import { obtenerEstadoVisual } from 'src/app/core/models/seguimiento/seguimiento-visual.constants';
import { environment } from 'src/environments/environment';

interface Compra {
  alegraId: string;
  pedidoId?: string | null;
  consolidadoId?: string | null;
  novedadActivaId?: string | null;
  modalidad?: string;
  estadoAdquisicion?: string;
  seguimiento?: { estado?: string };
  factura: {
    numero?: string;
    proveedorNombre?: string;
    productoNombre?: string;
    productoId?: string | number | null;
    estado?: string;
    fecha?: string;
    total?: number;
    totalPagado?: number;
    saldo?: number;
  };
}

type Accion = 'cancelar' | 'inmediata';

@Component({
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .estado-compra {
      display: inline-block;
      padding: .25rem .55rem;
      border: 1px solid transparent;
      border-radius: .4rem;
      font-size: .8125rem;
      font-weight: 600;
      line-height: 1.3;
    }
    .estado-compra--cancelada { color: #922634; background: #fce8eb; border-color: #efadb6; }
    .estado-compra--asociada { color: #294c3d; background: #e8f2ec; border-color: #abc7b6; }
    .estado-compra--libre { color: #7a4a10; background: #fff3df; border-color: #e7c288; }
    .estado-compra--inmediata { color: #574317; background: #fff1c9; border-color: #c29a45; }

    button.estado-compra--asociada:hover { text-decoration: underline; }
    .compra-logistica {
      display: inline-block;
      color: #344054;
      border: 1px solid var(--color-estado);
      background: var(--fondo-estado);
      border-radius: .375rem;
      padding: .2rem .45rem;
      font-size: .8125rem;
    }
    .fila-entrega-inmediata > td {
      border-top: 2px solid #bd984a;
      border-bottom: 2px solid #bd984a;
      --bs-table-bg: #fffbef;
      background-color: #fffbef;
    }
    .fila-entrega-inmediata > td:first-child { border-left: 3px solid #bd984a; }
    .fila-entrega-inmediata > td:last-child { border-right: 2px solid #bd984a; }
  `],
  template: `
    <section class="card p-3 p-lg-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 class="h3 mb-0">Compras</h1>
        <button type="button" class="btn btn-outline-secondary"
          [disabled]="cargando() || guardando()" (click)="cargar()">Actualizar</button>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-md-8">
          <label for="buscar-compras" class="form-label">Buscar compra</label>
          <input id="buscar-compras" #busqueda type="search" class="form-control"
            placeholder="Factura, proveedor, producto o pedido" (input)="filtro.set(busqueda.value)">
        </div>
        <div class="col-md-4">
          <label for="estado-compras" class="form-label">Tipo</label>
          <select id="estado-compras" #tipo class="form-select" (change)="seleccion.set(tipo.value)">
            <option value="">Todas las compras</option>
            <option value="libre">Sin asociar</option>
            <option value="asociada">Asociadas</option>
            <option value="falta-comprar">Falta comprar</option>
            <option value="inmediata">Entrega inmediata</option>
            <option value="cancelada">Canceladas</option>
          </select>
        </div>
      </div>

      @if (mensaje()) { <p class="alert alert-info" role="status">{{ mensaje() }}</p> }
      @if (error()) { <p class="alert alert-warning" role="alert">{{ error() }}</p> }
      @if (cargando()) { <p role="status">Cargando compras…</p> }

      <details class="border rounded p-3 mb-3"
        (toggle)="$any($event.target).open && cargarResumenPropietarios(mesPropietarios())">
        <summary class="fw-semibold">Resumen por propietario</summary>
        <label class="form-label mt-3" for="mes-propietarios">Mes del resumen</label>
        <input id="mes-propietarios" type="month" class="form-control mb-3"
          [value]="mesPropietarios()" (change)="cargarResumenPropietarios($any($event.target).value)">
        @if (cargandoPropietarios()) {
          <p role="status">Consultando resumen…</p>
        }
        @if (errorPropietarios()) {
          <p class="text-danger" role="alert">{{ errorPropietarios() }}</p>
        }
        @for (fila of resumenPropietarios(); track fila.propietario) {
          <details class="border rounded p-3 mb-2">
            <summary>{{ fila.propietario === 'PROPIO' ? 'Propios' : fila.propietario }}</summary>
            <div class="row g-2 mt-1">
              <div class="col-sm-6"><div class="border rounded p-3">
                <div>Compras</div>
                <strong>{{ moneda(fila.compras.total) }}</strong>
                <div>{{ fila.compras.cantidad }} facturas</div>
              </div></div>
              <div class="col-sm-6"><div class="border rounded p-3">
                <div>Ventas</div>
                <strong>{{ moneda(fila.ventas.total) }}</strong>
                <div>{{ fila.ventas.cantidad }} facturas</div>
              </div></div>
            </div>
          </details>
        }
      </details>

      <div class="table-responsive">
        <table class="table align-middle">
          <thead><tr>
            <th scope="col">Factura</th><th scope="col">Producto y proveedor</th>
            <th scope="col">Fecha</th><th scope="col">Total</th><th scope="col">Saldo</th>
            <th scope="col">Estado</th><th scope="col">Acciones</th>
          </tr></thead>
          <tbody>
            @for (compra of visibles(); track compra.alegraId) {
              @let tipoFila = tipoCompra(compra);
              @let inmediata = compra.modalidad === 'ENTREGA_INMEDIATA' && tipoFila !== 'cancelada';
              <tr [class.fila-entrega-inmediata]="inmediata">
                <td class="fw-semibold">{{ compra.factura.numero || compra.alegraId }}</td>
                <td>{{ compra.factura.productoNombre || 'Sin producto' }}
                  <small class="d-block text-muted">{{ compra.factura.proveedorNombre }}</small></td>
                <td>{{ compra.factura.fecha || '—' }}</td>
                <td class="text-nowrap">{{ moneda(compra.factura.total) }}</td>
                <td class="text-nowrap">{{ moneda(compra.factura.saldo) }}</td>
                <td>
                  <div class="d-flex flex-wrap align-items-center gap-1">
                    @if (compra.pedidoId; as pedidoId) {
                      <button type="button" class="estado-compra estado-compra--asociada"
                        [attr.aria-label]="'Ver detalle del pedido ' + pedidoId"
                        (click)="abrirPedidoAsociado(pedidoId)">
                        Pedido #{{ pedidoId }}
                      </button>
                    } @else if (tipoFila === 'libre') {
                      <span class="estado-compra estado-compra--libre">Sin asociar</span>
                    }

                    @if (tipoFila === 'cancelada') {
                      <span class="estado-compra estado-compra--cancelada">Cancelada</span>
                    }

                    @if (inmediata) {
                      <span class="estado-compra estado-compra--inmediata">Entrega inmediata</span>
                    }

                    @if (propietarioCompra(compra); as propietario) {
                      <span class="badge rounded-pill bg-light text-dark border text-capitalize">
                        {{ propietario.toLowerCase() }}
                      </span>
                    }

                    @if (tipoFila !== 'cancelada' && compra.estadoAdquisicion === 'PENDIENTE_COMPRA' &&
                      (!compra.seguimiento?.estado || compra.seguimiento?.estado === 'PENDIENTE' ||
                        compra.seguimiento?.estado === 'PENDIENTE_COMPRA')) {
                      <span class="compra-logistica"
                        style="--color-estado: #a12b4c; --fondo-estado: #fbeaf0">
                        Falta comprar
                      </span>
                    } @else if (tipoFila !== 'cancelada' && compra.seguimiento?.estado) {
                      @let visual = estadoVisual(compra.seguimiento?.estado);
                      <span class="compra-logistica"
                        [style.--color-estado]="visual.color"
                        [style.--fondo-estado]="visual.color + '20'">
                        {{ visual.nombre }}
                      </span>
                    }
                  </div>
                </td>
                <td>
                  @if (puedeRecibirEnBodega(compra)) {
                    <button type="button" class="btn btn-sm btn-outline-primary"
                      [disabled]="guardando() || cargando()"
                      (click)="recibirEnBodega(compra)">Confirmar recepción en bodega</button>
                  }
                  @if (urlVentaAlegra(compra); as enlace) {
                    <a class="btn btn-sm btn-outline-primary" [href]="enlace"
                      target="_blank" rel="noopener noreferrer">Generar factura de venta</a>
                  }
                  @if (puedeCancelar(compra)) {
                    <button type="button" class="btn btn-sm btn-outline-danger"
                      [disabled]="guardando() || cargando()" (click)="preparar(compra, 'cancelar')">Cancelar compra</button>
                  }
                  @if (tipoCompra(compra) === 'inmediata') {
                    <button type="button" class="btn btn-sm btn-outline-secondary"
                      [disabled]="guardando() || cargando()"
                      (click)="propietarioSeleccionado.set(propietarioCompra(compra) ?? ''); preparar(compra, 'inmediata')">
                      Asignar propietario
                    </button>
                  }
                  @if (puedeInmediata(compra)) {
                    <button type="button" class="btn btn-sm btn-outline-primary"
                      [disabled]="guardando() || cargando()" (click)="propietarioSeleccionado.set(''); preparar(compra, 'inmediata')">Definir como entrega inmediata</button>
                  }
                </td>
              </tr>
              @if (pendiente(); as cambio) {
                @if (cambio.compra.alegraId === compra.alegraId) {
                  <tr><td colspan="7">
                    <section class="alert alert-warning" aria-label="Confirmación de compra">
                      <strong>{{ cambio.accion === 'cancelar' ? 'Cancelar compra en el emulador' : 'Definir como entrega inmediata' }}</strong>
                      <p class="mb-2">Factura {{ cambio.compra.factura.numero || cambio.compra.alegraId }} ·
                        {{ cambio.compra.factura.productoNombre }} · {{ moneda(cambio.compra.factura.total) }}</p>
                      @if (cambio.accion === 'inmediata') {
                        <label class="form-label" for="propietario-compra">Propietario</label>
                        <select id="propietario-compra" class="form-select mb-2"
                          [disabled]="guardando()" [value]="propietarioSeleccionado()"
                          (change)="propietarioSeleccionado.set($any($event.target).value)">
                          <option value="">Propio</option>
                          <option value="DIEGO">Diego</option>
                          <option value="VALENTINA">Valentina</option>
                          <option value="ADRIANA">Adriana</option>
                          <option value="MARCO">Marco</option>
                        </select>
                      }
                      <button type="button" class="btn btn-primary me-2" [disabled]="guardando()" (click)="confirmar()">
                        {{ guardando() ? 'Guardando…' : 'Confirmar' }}
                      </button>
                      <button type="button" class="btn btn-outline-secondary" [disabled]="guardando()"
                        (click)="pendiente.set(null)">Volver</button>
                    </section>
                  </td></tr>
                }
              }
            } @empty {
              @if (!cargando() && !error()) { <tr><td colspan="7">No hay compras para esta búsqueda.</td></tr> }
            }
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class ComprasComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modales = inject(NgbModal);
  readonly estadoVisual = obtenerEstadoVisual;

  abrirPedidoAsociado(pedidoId: string): void {
    const modal = this.modales.open(DetallePedidoApiComponent, {
      size: 'xl',
      centered: true,
      scrollable: true
    });
    const detalle: DetallePedidoApiComponent = modal.componentInstance;
    detalle.pedidoId = pedidoId;
  }
  private readonly url = environment.apiBaseUrl + '/compras';
  private readonly compras = signal<Compra[]>([]);
  private readonly local = environment.useEmulators && !environment.production;
  private readonly formato = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0
  });

  readonly filtro = signal('');
  readonly seleccion = signal('');
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly pendiente = signal<{ compra: Compra; accion: Accion } | null>(null);
  readonly visibles = computed(() => {
    const filtro = this.filtro().trim().toLowerCase();
    const seleccion = this.seleccion();
    return this.compras().filter(compra =>
      (!seleccion || (seleccion === 'falta-comprar'
        ? compra.estadoAdquisicion === 'PENDIENTE_COMPRA' && this.tipoCompra(compra) !== 'cancelada'
        : this.tipoCompra(compra) === seleccion)) &&
      [compra.alegraId, compra.factura.numero, compra.factura.productoNombre,
        compra.factura.proveedorNombre, compra.pedidoId]
        .some(valor => String(valor ?? '').toLowerCase().includes(filtro))
    );
  });

  ngOnInit(): void { void this.cargar(); }

  async cargar(): Promise<void> {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(this.http.get<{ success: boolean; data: Compra[] }>(
        this.url, { params: { limit: '500' } }
      ).pipe(timeout(15000)));
      if (!respuesta.success || !Array.isArray(respuesta.data)) throw new Error('Respuesta inválida');
      this.compras.set(respuesta.data);
    } catch {
      this.error.set('No se pudo consultar Compras. Intenta actualizar.');
    } finally {
      this.cargando.set(false);
    }
  }

  preparar(compra: Compra, accion: Accion): void {
    this.error.set('');
    this.mensaje.set('');
    this.pendiente.set({ compra, accion });
  }

  puedeRecibirEnBodega(compra: Compra): boolean {
    return (Boolean(compra.pedidoId) || this.tipoCompra(compra) === 'inmediata') &&
      !compra.novedadActivaId &&
      compra.estadoAdquisicion === 'COMPRADO' &&
      compra.factura.saldo === 0 &&
      ['EN_CAMINO_USA', 'EN_CAMINO_MED'].includes(compra.seguimiento?.estado ?? '');
  }

  async recibirEnBodega(compra: Compra): Promise<void> {
    if (this.guardando() || this.cargando() || !this.puedeRecibirEnBodega(compra)) return;
    if (!window.confirm('¿Confirmas que recibiste esta compra en bodega?')) return;

    const coleccion = compra.pedidoId ? 'pedidos' : 'compras';
    const id = encodeURIComponent(String(compra.pedidoId ?? compra.alegraId));
    const url = environment.apiBaseUrl + '/seguimiento/' + coleccion + '/' + id;

    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');

    try {
      const respuesta = await firstValueFrom(this.http.patch<{ success: boolean }>(url, {
        modo: 'AVANCE',
        estado: 'ESPERA_DESPACHO'
      }).pipe(timeout(15000)));
      if (!respuesta.success) throw new Error('Respuesta inválida');
      await this.cargar();
      this.mensaje.set('Recepción en bodega confirmada.');
    } catch (error) {
      const detalle = error instanceof HttpErrorResponse ? error.error?.message : null;
      await this.cargar();
      this.error.set(typeof detalle === 'string'
        ? detalle : 'No se pudo confirmar la recepción. Revisa el estado actualizado.');
    } finally {
      this.guardando.set(false);
    }
  }

  readonly propietarioSeleccionado = signal('');
  readonly mesPropietarios = signal(new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit'
  }).format(new Date()));
  readonly resumenPropietarios = signal<{
    propietario: string;
    compras: { cantidad: number; total: number };
    ventas: { cantidad: number; total: number };
  }[]>([]);
  readonly cargandoPropietarios = signal(false);
  readonly errorPropietarios = signal('');
  private consultaPropietarios = 0;

  async cargarResumenPropietarios(mes: string): Promise<void> {
    if (!mes) return;
    const consulta = ++this.consultaPropietarios;
    this.mesPropietarios.set(mes);
    this.cargandoPropietarios.set(true);
    this.errorPropietarios.set('');
    this.resumenPropietarios.set([]);
    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: ReturnType<ComprasComponent['resumenPropietarios']>;
      }>(this.url + '/resumen-propietarios', { params: { mes } }).pipe(timeout(15000)));
      if (!respuesta.success || !Array.isArray(respuesta.data)) throw new Error();
      if (consulta === this.consultaPropietarios) this.resumenPropietarios.set(respuesta.data);
    } catch {
      if (consulta === this.consultaPropietarios) {
        this.errorPropietarios.set('No se pudo cargar el resumen por propietario.');
      }
    } finally {
      if (consulta === this.consultaPropietarios) this.cargandoPropietarios.set(false);
    }
  }

  async confirmar(): Promise<void> {
    const cambio = this.pendiente();
    if (!cambio || this.guardando()) return;
    this.guardando.set(true);
    this.error.set('');
    const url = this.url + '/' + encodeURIComponent(cambio.compra.alegraId);

    try {
      const peticion = cambio.accion === 'cancelar'
        ? this.http.post<{ success: boolean }>(url + '/cancelar-local', {})
        : this.http.patch<{ success: boolean }>(url + '/modalidad', { modalidad: 'ENTREGA_INMEDIATA', propietario: this.propietarioSeleccionado() || null });
      const respuesta = await firstValueFrom(peticion.pipe(timeout(15000)));
      if (!respuesta.success) throw new Error('Respuesta inválida');
      this.pendiente.set(null);
      this.mensaje.set(cambio.accion === 'cancelar' ? 'Compra cancelada en el emulador.' : 'Compra definida como entrega inmediata.');
      await this.cargar();
      if (this.consultaPropietarios) void this.cargarResumenPropietarios(this.mesPropietarios());
    } catch (error) {
      const detalle = error instanceof HttpErrorResponse ? error.error?.message : null;
      this.pendiente.set(null);
      await this.cargar();
      this.error.set(typeof detalle === 'string' ? detalle : 'No se pudo confirmar el resultado. Revisa el estado actualizado de la compra.');
    } finally {
      this.guardando.set(false);
    }
  }

  propietarioCompra(compra: Compra): string | null {
    return (compra as Compra & { propietario?: string | null }).propietario ?? null;
  }

  tipoCompra(compra: Compra): string {
    if (compra.seguimiento?.estado === 'CANCELADO' ||
        ['void', 'cancelled', 'canceled'].includes(compra.factura.estado ?? '')) return 'cancelada';
    if (compra.pedidoId != null) return 'asociada';
    return compra.modalidad === 'ENTREGA_INMEDIATA' ? 'inmediata' : 'libre';
  }

  urlVentaAlegra(compra: Compra): string | null {
    if (this.tipoCompra(compra) !== 'inmediata' || compra.novedadActivaId ||
        compra.factura.saldo !== 0 || compra.seguimiento?.estado !== 'ESPERA_DESPACHO') {
      return null;
    }

    const productoId = String(compra.factura.productoId ?? '').trim();
    return /^[1-9][0-9]*$/.test(productoId)
      ? 'https://app.alegra.com/invoice/add/idItem/' + productoId
      : null;
  }

  puedeCancelar(compra: Compra): boolean {
    const f = compra.factura;
    return this.local && this.tipoCompra(compra) === 'libre' &&
      !compra.novedadActivaId && compra.consolidadoId == null &&
      compra.estadoAdquisicion === 'PENDIENTE_COMPRA' &&
      ['PENDIENTE', 'PENDIENTE_COMPRA'].includes(compra.seguimiento?.estado ?? 'PENDIENTE') &&
      f.estado === 'open' && f.totalPagado === 0 && f.saldo === f.total && (f.total ?? 0) > 0;
  }

  puedeInmediata(compra: Compra): boolean {
    return this.tipoCompra(compra) === 'libre' && !compra.novedadActivaId &&
      compra.factura.saldo === 0 &&
      !['CANCELADO', 'NOVEDAD', 'ENTREGADO_CLIENTE'].includes(compra.seguimiento?.estado ?? '');
  }

  moneda(valor?: number): string {
    return typeof valor === 'number' ? this.formato.format(valor) : '—';
  }
}
