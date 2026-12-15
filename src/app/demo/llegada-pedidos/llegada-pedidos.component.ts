import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, TemplateRef, inject } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import { obtenerEstadoVisual } from 'src/app/core/models/seguimiento/seguimiento-visual.constants';

interface PedidoBodega {
  pedidoId: string;
  cliente: string;
  producto: string;
  productoId: string | null;
  fecha: string;
  estado: string;
  saldo: number | null;
  pedidosPendientes: number | null;
  fechaLlegada: string | null;
  puedeRecibir: boolean;
}

@Component({
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .fila-bodega > td:first-child {
      position: relative;
      padding-inline-start: 1rem;
    }

    .fila-bodega > td:first-child::before {
      content: '';
      position: absolute;
      inset-block: .35rem;
      inset-inline-start: 0;
      width: .25rem;
      border-radius: .25rem;
      background: var(--estado-bodega-color);
      pointer-events: none;
    }

    .estado-bodega {
      display: inline-block;
      padding: .25rem .5rem;
      border: 1px solid var(--estado-bodega-color);
      border-radius: .375rem;
      background: var(--estado-bodega-fondo);
      color: #344054;
      font-size: .8125rem;
      font-weight: 600;
      line-height: 1.35;
    }
  `],
  template: `
    <main class="container py-4">
      <header class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 class="h3 mb-0">Llegada de pedidos</h1>
        <button type="button" class="btn btn-outline-secondary"
          [disabled]="cargando || confirmando" (click)="cargar()">
          Actualizar
        </button>
      </header>

      @if (errorCarga) {
        <div class="alert alert-warning" role="alert">{{ errorCarga }}</div>
      }

      @if (cargando) {
        <p role="status">Cargando pedidos…</p>
      }

      @if (puedeConsultar) {
        <label for="buscar-bodega" class="form-label">Buscar pedido</label>
        <input #busqueda id="buscar-bodega" type="search" class="form-control mb-3"
          placeholder="Producto, cliente o número de pedido"
          (input)="filtro = busqueda.value">

        <div class="table-responsive border rounded">
          <table class="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Cliente</th>
                <th scope="col">Producto</th>
                <th scope="col">Estado</th>
                <th scope="col" class="text-end">Saldo</th>
                <th scope="col">Llegada</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (pedido of pedidosVisibles; track pedido.pedidoId) {
                @let visual = estadoVisual(pedido.estado);
                <tr class="fila-bodega"
                  [style.--estado-bodega-color]="visual.color"
                  [style.--estado-bodega-fondo]="visual.color + '20'">
                  <td>
                    <button type="button" class="btn btn-link p-0 fw-bold text-nowrap"
                      [attr.aria-label]="'Ver detalle del pedido ' + pedido.pedidoId"
                      (click)="abrirDetallePedido(pedido, detallePedido)">
                      #{{ pedido.pedidoId }}
                    </button>
                  </td>
                  <td>
                    {{ pedido.cliente }}
                    <small class="d-block text-muted">
                      Pedidos pendientes · {{ pedido.pedidosPendientes ?? 'No disponible' }}
                    </small>
                  </td>
                  <td>{{ pedido.producto }}</td>
                  <td>
                    <span class="estado-bodega">{{ estadoVisible(pedido.estado) }}</span>
                  </td>
                  <td class="text-end text-nowrap">{{ moneda(pedido.saldo) }}</td>
                  <td class="text-nowrap">{{ fechaColombia(pedido.fechaLlegada) }}</td>
                  <td>
                    @if (pedido.puedeRecibir) {
                      <button type="button" class="btn btn-sm btn-primary text-nowrap"
                        [disabled]="cargando"
                        (click)="abrirRecepcion(pedido, recepcion)">
                        Confirmar llegada
                      </button>
                    }
                    @if (pedido.fechaLlegada) {
                      <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap"
                        (click)="abrirRotulo(pedido, rotulo)">
                        Ver rótulo
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="text-center py-4">No hay pedidos para esta búsqueda.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <ng-template #fotoProductoBodega let-pedido>
            @if (cargandoFotoDetalle) {
              <p class="text-muted mb-3" role="status">Cargando foto del producto…</p>
            } @else if (fotoDetalleUrl) {
              <figure class="border rounded bg-white p-2 mb-3">
                <div class="overflow-auto text-center" style="max-height: 65vh">
                  <img [src]="fotoDetalleUrl" [alt]="pedido.producto"
                    [style.width]="fotoDetalleAmpliada ? '170%' : '100%'"
                    [style.max-height]="fotoDetalleAmpliada ? null : 'min(52vh, 420px)'"
                    style="object-fit: contain; height: auto"
                    referrerpolicy="no-referrer"
                    (error)="fotoDetalleUrl = null; mensajeFotoDetalle = 'No se pudo abrir la foto del producto.'">
                </div>
                <figcaption class="d-flex justify-content-end mt-2">
                  <button type="button" class="btn btn-sm btn-outline-secondary"
                    [attr.aria-pressed]="fotoDetalleAmpliada"
                    (click)="fotoDetalleAmpliada = !fotoDetalleAmpliada">
                    {{ fotoDetalleAmpliada ? 'Restablecer tamaño' : 'Ampliar foto' }}
                  </button>
                </figcaption>
              </figure>
            } @else {
              <p class="small text-muted mb-3">{{ mensajeFotoDetalle }}</p>
            }
      </ng-template>

      <ng-template #detallePedido let-modal>
        <div class="modal-header">
          <h2 class="modal-title h5" id="titulo-detalle-bodega">
            Detalle del pedido #{{ seleccionado?.pedidoId }}
          </h2>
          <button type="button" class="btn-close" aria-label="Cerrar" (click)="modal.close()"></button>
        </div>
        @if (seleccionado; as pedido) {
          <div class="modal-body">
            <section class="border rounded p-3 mb-3" aria-labelledby="producto-detalle-bodega">
              <h3 class="h5 mb-1" id="producto-detalle-bodega">{{ pedido.producto }}</h3>
              <p class="mb-0 text-muted">{{ pedido.cliente }}</p>
            </section>

            <ng-container
              *ngTemplateOutlet="fotoProductoBodega; context: { $implicit: pedido }">
            </ng-container>

            <dl class="mb-0">
              <div class="d-flex flex-wrap justify-content-between gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Estado</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ estadoVisible(pedido.estado) }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Fecha del pedido</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ fechaPedidoVisible(pedido.fecha) }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Fecha de llegada</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ fechaColombia(pedido.fechaLlegada) }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Pedidos pendientes del cliente</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ pedido.pedidosPendientes ?? 'No disponible' }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between gap-2 pt-2">
                <dt class="text-muted fw-normal">Saldo del pedido</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ moneda(pedido.saldo) }}</dd>
              </div>
            </dl>
          </div>
          <div class="modal-footer">
            @if (pedido.fechaLlegada) {
              <button type="button" class="btn btn-outline-primary"
                (click)="modal.close(); abrirRotulo(pedido, rotulo)">
                Ver rótulo
              </button>
            }
            <button type="button" class="btn btn-outline-secondary" (click)="modal.close()">Cerrar</button>
          </div>
        }
      </ng-template>

      <ng-template #recepcion let-modal>
        <div class="modal-header">
          <h2 class="modal-title h5" id="titulo-recepcion">
            Confirmar llegada · #{{ seleccionado?.pedidoId }}
          </h2>
        </div>
        @if (seleccionado; as pedido) {
          <div class="modal-body">
            <h3 class="h5 mb-3">{{ pedido.producto }}</h3>

            <ng-container
              *ngTemplateOutlet="fotoProductoBodega; context: { $implicit: pedido }">
            </ng-container>

            <dl class="mb-0 border rounded px-3">
              <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Cliente</dt>
                <dd class="mb-0 ms-auto fw-semibold text-end">{{ pedido.cliente }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2 py-2">
                <dt class="text-muted fw-normal">Fecha del pedido</dt>
                <dd class="mb-0 ms-auto fw-semibold text-nowrap">{{ fechaPedidoVisible(pedido.fecha) }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2 py-2 border-top">
                <dt class="text-muted fw-normal">Saldo del pedido</dt>
                <dd class="mb-0 ms-auto fw-semibold text-end text-nowrap">{{ moneda(pedido.saldo) }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2 py-2 border-top">
                <dt class="text-muted fw-normal">Pedidos pendientes</dt>
                <dd class="mb-0 ms-auto fw-semibold text-end">{{ pedido.pedidosPendientes ?? 'No disponible' }}</dd>
              </div>
              <div class="d-flex flex-wrap justify-content-between align-items-baseline gap-2 py-2 border-top">
                <dt class="text-muted fw-normal">Fecha de llegada</dt>
                <dd class="mb-0 ms-auto fw-semibold text-end text-nowrap">{{ fechaColombia(pedido.fechaLlegada) }}</dd>
              </div>
            </dl>
            @if (errorRecepcion) {
              <div class="alert alert-warning mt-3 mb-0" role="alert">{{ errorRecepcion }}</div>
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary"
              [disabled]="confirmando" (click)="modal.close()">Cerrar</button>
            <button type="button" class="btn btn-primary"
              [disabled]="confirmando || recepcionBloqueada"
              (click)="confirmar(pedido, modal, rotulo)">
              {{ confirmando ? 'Confirmando…' : 'Recibir #' + pedido.pedidoId }}
            </button>
          </div>
        }
      </ng-template>

      <ng-template #rotulo let-modal>
        <div class="modal-header">
          <h2 class="modal-title h5" id="titulo-rotulo-bodega">Rótulo del pedido</h2>
          <button type="button" class="btn-close" aria-label="Cerrar" (click)="modal.close()"></button>
        </div>
        @if (seleccionado; as pedido) {
          <div class="modal-body">
            <p class="fw-bold">{{ pedido.cliente }} - #{{ pedido.pedidoId }}</p>
            <dl class="mb-0">
              <div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Pedidos pendientes</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ pedido.pedidosPendientes ?? 'No disponible' }}</dd>
              </div>
              <div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2 py-2 border-bottom">
                <dt class="text-muted fw-normal">Saldo</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ moneda(pedido.saldo) }}</dd>
              </div>
              <div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2 pt-2">
                <dt class="text-muted fw-normal">Fecha de llegada</dt>
                <dd class="mb-0 ms-auto fw-semibold">{{ fechaColombia(pedido.fechaLlegada) }}</dd>
              </div>
            </dl>
          </div>
        }
        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" (click)="modal.close()">Cerrar</button>
        </div>
      </ng-template>
    </main>
  `
})
export class LlegadaPedidosComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modales = inject(NgbModal);
  private readonly url = `${environment.apiBaseUrl}/seguimiento`;
  private readonly formatoMoneda = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0
  });
  private readonly formatoFecha = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric'
  });

  readonly estadoVisual = obtenerEstadoVisual;
  pedidos: PedidoBodega[] = [];
  seleccionado: PedidoBodega | null = null;
  filtro = '';
  errorCarga = '';
  errorRecepcion = '';
  cargando = false;
  confirmando = false;
  puedeConsultar = false;
  recepcionBloqueada = false;

  ngOnInit(): void {
    void this.cargar();
  }

  get pedidosVisibles(): PedidoBodega[] {
    const filtro = this.normalizar(this.filtro);
    return filtro
      ? this.pedidos.filter(p =>
          [p.pedidoId, p.cliente, p.producto, p.productoId ?? '']
            .some(valor => this.normalizar(valor).includes(filtro)))
      : this.pedidos;
  }

  async cargar(): Promise<boolean> {
    if (this.cargando) return false;

    this.cargando = true;
    this.errorCarga = '';
    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: PedidoBodega[];
      }>(`${this.url}/bodega/pendientes`));

      if (!respuesta.success || !Array.isArray(respuesta.data)) {
        throw new Error('Respuesta inválida');
      }
      this.pedidos = respuesta.data;
      this.puedeConsultar = true;
      return true;
    } catch (error) {
      this.pedidos = [];
      this.puedeConsultar = false;
      this.errorCarga = error instanceof HttpErrorResponse &&
        (error.status === 401 || error.status === 403)
        ? 'Inicia sesión con una cuenta de Bodega o Administrador para consultar los pedidos.'
        : 'No se pudo consultar Bodega. Intenta actualizar.';
      return false;
    } finally {
      this.cargando = false;
    }
  }

  fotoDetalleUrl: string | null = null;
  fotoDetalleAmpliada = false;
  cargandoFotoDetalle = false;
  mensajeFotoDetalle = '';
  private solicitudFotoDetalle = 0;

  private async cargarFotoDetalle(pedido: PedidoBodega): Promise<void> {
    const solicitud = ++this.solicitudFotoDetalle;
    this.fotoDetalleUrl = null;
    this.fotoDetalleAmpliada = false;
    this.mensajeFotoDetalle = '';
    this.cargandoFotoDetalle = true;

    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: { url: string | null };
      }>(`${this.url}/bodega/pedidos/${encodeURIComponent(pedido.pedidoId)}/fotografia`));

      if (solicitud !== this.solicitudFotoDetalle) return;
      if (!respuesta.success) throw new Error('Respuesta inválida.');
      this.fotoDetalleUrl = respuesta.data.url;
      this.mensajeFotoDetalle = respuesta.data.url ? '' : 'El producto no tiene foto disponible.';
    } catch {
      if (solicitud === this.solicitudFotoDetalle) {
        this.mensajeFotoDetalle = 'No se pudo cargar la foto del producto.';
      }
    } finally {
      if (solicitud === this.solicitudFotoDetalle) this.cargandoFotoDetalle = false;
    }
  }

  abrirDetallePedido(pedido: PedidoBodega, plantilla: TemplateRef<unknown>): void {
    void this.cargarFotoDetalle(pedido);
    this.seleccionado = pedido;
    this.modales.open(plantilla, {
      size: 'lg',
      centered: true,
      scrollable: true,
      ariaLabelledBy: 'titulo-detalle-bodega'
    });
  }

  fechaPedidoVisible(fecha: string): string {
    const partes = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(fecha);
    return partes ? [partes[3], partes[2], partes[1]].join('/') : fecha || 'No disponible';
  }

  abrirRecepcion(pedido: PedidoBodega, plantilla: TemplateRef<unknown>): void {
    if (!pedido.puedeRecibir || this.confirmando) return;
    this.seleccionado = pedido;
    void this.cargarFotoDetalle(pedido);
    this.errorRecepcion = '';
    this.recepcionBloqueada = false;
    this.modales.open(plantilla, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      keyboard: false,
      ariaLabelledBy: 'titulo-recepcion'
    });
  }

  abrirRotulo(pedido: PedidoBodega, plantilla: TemplateRef<unknown>): void {
    if (!pedido.fechaLlegada) return;
    this.seleccionado = pedido;
    this.modales.open(plantilla, { centered: true, ariaLabelledBy: 'titulo-rotulo-bodega' });
  }

  async confirmar(
    pedido: PedidoBodega,
    modal: { close(): void },
    rotulo: TemplateRef<unknown>
  ): Promise<void> {
    if (this.confirmando || this.recepcionBloqueada) return;

    this.confirmando = true;
    this.errorRecepcion = '';
    try {
      const respuesta = await firstValueFrom(this.http.patch<{ success: boolean }>(
        `${this.url}/pedidos/${encodeURIComponent(pedido.pedidoId)}`,
        { estado: 'ESPERA_DESPACHO', modo: 'AVANCE' }
      ));

      if (!respuesta.success) throw new Error('Respuesta inválida');

      modal.close();
      const cargado = await this.cargar();
      const recibido = this.pedidos.find(p => p.pedidoId === pedido.pedidoId);
      if (cargado && recibido?.fechaLlegada) {
        this.abrirRotulo(recibido, rotulo);
      } else if (cargado) {
        this.errorCarga = 'Recepción confirmada. Actualiza la lista para consultar el rótulo.';
      }
    } catch (error) {
      const detalle = error instanceof HttpErrorResponse ? error.error?.message : null;
      this.errorRecepcion = typeof detalle === 'string' && detalle
        ? detalle
        : 'No se pudo confirmar el resultado. Cierra y actualiza la lista para verificar el estado.';
      this.recepcionBloqueada = true;
    } finally {
      this.confirmando = false;
    }
  }

  moneda(saldo: number | null): string {
    return saldo === null ? 'No disponible' : this.formatoMoneda.format(saldo);
  }

  fechaColombia(valor: string | null): string {
    if (!valor) return 'Pendiente';
    const fecha = new Date(valor);
    return Number.isFinite(fecha.getTime()) ? this.formatoFecha.format(fecha) : 'No disponible';
  }

  estadoVisible(estado: string): string {
    const etiquetas: Record<string, string> = {
      EN_CAMINO_USA: 'En camino a USA',
      ENTREGADO_USA: 'Recibido en USA',
      EN_CAMINO_MED: 'En camino a MED',
      ESPERA_DESPACHO: 'Espera de despacho',
      CANCELADO: 'Cancelado',
      NOVEDAD: 'Novedad',
      PENDIENTE: 'Pendiente'
    };
    return etiquetas[estado] ?? estado;
  }

  private normalizar(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }
}
