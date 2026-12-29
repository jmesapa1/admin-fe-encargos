import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import type { FilaHistorica } from './historico-excel';

interface CursorHistorico {
  fecha: string;
  id: string;
}

interface PaginaHistorica {
  filas: FilaHistorica[];
  siguiente: CursorHistorico | null;
}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card">
      <div class="card-body">
        <h1 class="h4">Histórico de pedidos 2026</h1>
        <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <label for="periodo-historico" class="form-label">Período</label>
            <select #selector id="periodo-historico" class="form-select w-auto"
              [disabled]="cargando || exportando" (change)="cambiarPeriodo(selector.value)">
              <option value="ambos">Noviembre y diciembre</option>
              <option value="noviembre">Noviembre</option>
              <option value="diciembre">Diciembre</option>
            </select>
          </div>
          <button type="button" class="btn btn-outline-primary"
            [disabled]="cargando || exportando || !!error || !filas.length" (click)="exportarExcel()">
            {{ exportando ? 'Preparando Excel…' : 'Exportar a Excel' }}
          </button>
        </div>
        @if (errorExportacion) {
          <div class="alert alert-warning" role="alert">{{ errorExportacion }}</div>
        }
        @if (error) {
          <div class="alert alert-warning" role="alert">{{ error }}</div>
          <button type="button" class="btn btn-outline-primary mb-3"
            [disabled]="cargando" (click)="cargar()">Reintentar</button>
        }
        @if (cargando) {
          <p role="status">Cargando pedidos…</p>
        }
        <div class="table-responsive">
          <table class="table table-striped align-middle">
            <caption class="visually-hidden">Resumen de pedidos de noviembre y diciembre de 2026</caption>
            <thead>
              <tr>
                <th scope="col">ID pedido</th>
                <th scope="col">Fecha pedido</th>
                <th scope="col">Fecha compra</th>
                <th scope="col">Medio de pago</th>
                <th scope="col" class="text-end">Costo producto</th>
                <th scope="col" class="text-end">Valor venta</th>
                <th scope="col" class="text-end">Anticipo cliente</th>
                <th scope="col">Fecha anticipo</th>
              </tr>
            </thead>
            <tbody>
              @for (fila of filas; track fila) {
                <tr>
                  <th scope="row">{{ fila.id }}</th>
                  <td class="text-nowrap">{{ mostrarFecha(fila.fechaPedido) }}</td>
                  <td class="text-nowrap">{{ mostrarFecha(fila.fechaCompra) }}</td>
                  <td>{{ fila.medioPago ?? 'Sin registro' }}</td>
                  <td class="text-end text-nowrap">{{ mostrarMonto(fila.costoProducto) }}</td>
                  <td class="text-end text-nowrap">{{ mostrarMonto(fila.valorVenta) }}</td>
                  <td class="text-end text-nowrap">{{ mostrarMonto(fila.anticipo) }}</td>
                  <td class="text-nowrap">{{ mostrarFecha(fila.fechaAnticipo) }}</td>
                </tr>
              } @empty {
                @if (!cargando && !error) {
                  <tr><td colspan="8" class="text-center">No hay pedidos en este período.</td></tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (siguiente && !error) {
          <button type="button" class="btn btn-outline-primary"
            [disabled]="cargando || exportando" (click)="cargar()">Cargar más pedidos</button>
        }
      </div>
    </section>
  `
})
export class HistoricoPedidosComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly moneda = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0
  });

  filas: FilaHistorica[] = [];
  siguiente: CursorHistorico | null = null;
  cargando = false;
  error = '';
  exportando = false;
  errorExportacion = '';
  private periodo = 'ambos';

  ngOnInit(): void {
    void this.cargar();
  }

  cambiarPeriodo(periodo: string): void {
    this.periodo = periodo;
    this.filas = [];
    this.siguiente = null;
    this.errorExportacion = '';
    void this.cargar();
  }

  async cargar(): Promise<void> {
    if (this.cargando || this.exportando) return;
    this.cargando = true;
    this.error = '';
    try {
      const data = await this.consultarPagina(this.periodo, this.siguiente);
      this.filas = [...this.filas, ...data.filas];
      this.siguiente = data.siguiente;
    } catch (error) {
      const mensaje = error instanceof HttpErrorResponse ? error.error?.message : null;
      this.error = typeof mensaje === 'string' ? mensaje : 'No se pudo cargar el histórico.';
    } finally {
      this.cargando = false;
    }
  }

  async exportarExcel(): Promise<void> {
    if (this.cargando || this.exportando || this.error || !this.filas.length) return;
    this.exportando = true;
    this.errorExportacion = '';

    try {
      const periodo = this.periodo;
      const filas = [...this.filas];
      const cursores = new Set<string>();
      let cursor = this.siguiente;
      while (cursor) {
        const clave = JSON.stringify([cursor.fecha, cursor.id]);
        if (cursores.has(clave)) throw new Error('La API repitió una página.');
        cursores.add(clave);
        const pagina = await this.consultarPagina(periodo, cursor);
        filas.push(...pagina.filas);
        cursor = pagina.siguiente;
      }
      const { descargarExcelHistorico } = await import('./historico-excel');
      await descargarExcelHistorico(filas, periodo);
    } catch {
      this.errorExportacion = 'No fue posible generar el Excel completo. Intenta exportar de nuevo.';
    } finally {
      this.exportando = false;
    }
  }

  private async consultarPagina(periodo: string, cursor: CursorHistorico | null): Promise<PaginaHistorica> {
    let params = new HttpParams().set('periodo', periodo);
    if (cursor) {
      params = params.set('despuesFecha', cursor.fecha).set('despuesId', cursor.id);
    }
    const { data } = await firstValueFrom(this.http.get<{ data: PaginaHistorica }>(
      `${environment.apiBaseUrl}/historico/pedidos`, { params }
    ));
    return data;
  }

  mostrarFecha(fecha: string | null): string {
    return fecha ? fecha.split('-').reverse().join('/') : 'Sin registro';
  }

  mostrarMonto(valor: number | null): string {
    return valor === null ? 'Sin registro' : this.moneda.format(valor);
  }
}
