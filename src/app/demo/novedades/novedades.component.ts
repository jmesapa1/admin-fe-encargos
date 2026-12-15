
import {
  PrevisualizarResolucionComponent
} from './previsualizar-resolucion/previsualizar-resolucion.component';

import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import { FormsModule } from '@angular/forms';
import { Component, OnInit, inject } from '@angular/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';

import type { TemplateRef } from '@angular/core';

import {
  NovedadesMonitorService,
  NovedadesMonitorResultado,
  NovedadMonitorHttp
} from './novedades-monitor.service';

@Component({
  selector: 'app-novedades',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbPaginationModule
  ],
  templateUrl: './novedades.component.html',
  styleUrls: ['./novedades.component.scss']
})
export class NovedadesComponent implements OnInit {

  private readonly api = inject(NovedadesMonitorService);

  private readonly modal = inject(NgbModal);

  resultado: NovedadesMonitorResultado | null = null;

  seleccionada: (NovedadMonitorHttp & {
    estadoDevolucion?: 'PENDIENTE' | 'CONFIRMADA';
    valorDevolucionPendiente?: number;
    valorDevuelto?: number;
  }) | null = null;

  private readonly http = inject(HttpClient);
  readonly devolucionLocal = environment.useEmulators && !environment.production;
  fechaDevolucion = '';
  referenciaDevolucion = '';
  guardandoDevolucion = false;
  errorDevolucion = '';

  async confirmarDevolucion(): Promise<void> {
    const novedad = this.seleccionada;
    const referencia = this.referenciaDevolucion.trim();

    if (
      !this.devolucionLocal ||
      novedad?.estadoDevolucion !== 'PENDIENTE' ||
      this.guardandoDevolucion ||
      !this.fechaDevolucion ||
      !referencia
    ) return;

    this.guardandoDevolucion = true;
    this.errorDevolucion = '';

    try {
      const respuesta = await firstValueFrom(
        this.http.post<{ success: boolean; data: { valor: number } }>(
          `${environment.apiBaseUrl}/novedades/${encodeURIComponent(novedad.id)}/devolucion/confirmar-simulada`,
          { fecha: this.fechaDevolucion, referencia, confirmado: true }
        )
      );

      if (!respuesta.success) {
        this.errorDevolucion = 'El servidor no confirmó el registro.';
        return;
      }

      if (this.seleccionada?.id === novedad.id) {
        this.seleccionada = {
          ...novedad,
          estadoDevolucion: 'CONFIRMADA',
          valorDevolucionPendiente: 0,
          valorDevuelto: respuesta.data.valor
        };
      }

      this.cargar();
      const detalle = await firstValueFrom(this.api.obtener(novedad.id));
      if (this.seleccionada?.id === novedad.id) this.seleccionada = detalle;
    } catch (error: any) {
      this.errorDevolucion = this.seleccionada?.estadoDevolucion === 'CONFIRMADA'
        ? 'Se guardó la devolución. Vuelve a abrir el detalle para actualizar el historial.'
        : error?.error?.message ?? 'No fue posible confirmar la devolución.';
    } finally {
      this.guardandoDevolucion = false;
    }
  }

  cargando = false;
  cargandoDetalle = false;

  error = '';
  errorDetalle = '';

  busqueda = '';
  estado = 'TODOS';

  pagina = 1;
  limite = 10;

  readonly filtros = [
    { id: 'TODOS', nombre: 'Todos' },
    { id: 'ACTIVAS', nombre: 'Activas' },
    {
      id: 'PENDIENTE_RESPUESTA_CLIENTE',
      nombre: 'Pendiente cliente'
    },
    { id: 'EN_GESTION', nombre: 'En gestión' },
    {
      id: 'EN_ESPERA_PROVEEDOR',
      nombre: 'Espera proveedor'
    },
    { id: 'SOLUCIONADA', nombre: 'Solucionadas' },
    { id: 'CANCELADA', nombre: 'Canceladas' }
  ];


  abrirResolucionNovedad(
    novedad: NovedadMonitorHttp | null
  ): void {

    if (
      !novedad ||
      ['SOLUCIONADA', 'CANCELADA'].includes(novedad.estado)
    ) return;

    const modal = this.modal.open(
      PrevisualizarResolucionComponent,
      {
        size: 'lg',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        keyboard: false
      }
    );

    const componente: PrevisualizarResolucionComponent =
      modal.componentInstance;

    componente.pedidoId = novedad.pedidoId;

    modal.result.then(

      resultado => {

        if (!resultado?.resuelta) return;

        this.cargar();

        this.cargandoDetalle = true;
        this.errorDetalle = '';

        this.api.obtener(novedad.id).subscribe({

          next: detalle => {

            this.seleccionada = detalle;
            this.cargandoDetalle = false;

          },

          error: error => {

            this.errorDetalle =
              error?.error?.message ??
              'La resolucion fue aplicada, pero no se pudo actualizar el detalle.';

            this.cargandoDetalle = false;

          }

        });

      },

      () => {
        // Cierre sin resolución.
      }

    );

  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {

    if (this.cargando) return;

    this.cargando = true;
    this.error = '';

    this.api.listar().subscribe({

      next: resultado => {

        this.resultado = resultado;
        this.pagina = 1;
        this.cargando = false;

      },

      error: error => {

        this.error = error?.error?.message ??
          'No fue posible consultar las novedades.';

        this.cargando = false;

      }

    });

  }

  get filtradas(): NovedadMonitorHttp[] {

    const termino = this.busqueda
      .trim().toLowerCase();

    return (this.resultado?.novedades ?? [])
      .filter(novedad => {

        const activa = ![
          'SOLUCIONADA', 'CANCELADA'
        ].includes(novedad.estado);

        const coincideEstado =
          this.estado === 'TODOS' ||
          (this.estado === 'ACTIVAS' && activa) ||
          this.estado === novedad.estado;

        const texto = [

          novedad.pedidoId,
          novedad.productoNombre,
          this.etiquetaTipo(novedad.tipo),
          this.etiquetaEstado(novedad.estado)

        ].join(' ').toLowerCase();

        return coincideEstado &&
          texto.includes(termino);

      });

  }

  get visibles(): NovedadMonitorHttp[] {

    const inicio =
      (this.pagina - 1) * this.limite;

    return this.filtradas.slice(
      inicio,
      inicio + this.limite
    );

  }

  cambiarEstado(estado: string): void {

    this.estado = estado;
    this.pagina = 1;

  }

  limpiar(): void {

    this.busqueda = '';
    this.estado = 'TODOS';
    this.pagina = 1;

  }

  etiquetaTipo(tipo: string): string {

    const nombres: Record<string, string> = {

      AGOTAMIENTO_EXISTENCIAS:
        'Agotamiento de existencias',

      DEMORA_PROCESAMIENTO:
        'Demora en procesamiento',

      CANCELACION_PROVEEDOR:
        'Cancelación del proveedor'

    };

    return nombres[tipo] ?? tipo;

  }

  etiquetaEstado(estado: string): string {

    const nombres: Record<string, string> = {

      PENDIENTE_RESPUESTA_CLIENTE:
        'Pendiente cliente',

      EN_GESTION: 'En gestión',

      EN_ESPERA_PROVEEDOR:
        'Espera proveedor',

      SOLUCIONADA: 'Solucionada',

      CANCELADA: 'Cancelada'

    };

    return nombres[estado] ?? estado;

  }

  colorEstado(estado: string): string {

    const colores: Record<string, string> = {

      PENDIENTE_RESPUESTA_CLIENTE:
        'bg-warning text-dark',

      EN_GESTION: 'bg-info text-dark',

      EN_ESPERA_PROVEEDOR:
        'bg-secondary',

      SOLUCIONADA: 'bg-success',

      CANCELADA: 'bg-danger'

    };

    return colores[estado] ?? 'bg-secondary';

  }

  etiquetaAlternativa(valor: string): string {

    const nombres: Record<string, string> = {

      CONTINUAR_ESPERANDO: 'Continuar esperando',

      CAMBIAR_PRODUCTO: 'Cambiar de producto',

      CAMBIAR_TALLA: 'Cambiar de talla'

    };

    return nombres[valor] ?? valor;

  }

  fecha(valor: unknown): string {

    if (!valor) return '—';

    let fecha: Date;

    if (
      typeof valor === 'string' ||
      typeof valor === 'number'
    ) {

      fecha = new Date(valor);

    } else if (typeof valor === 'object') {

      const timestamp = valor as {
        _seconds?: number;
        seconds?: number;
      };

      const segundos =
        timestamp._seconds ?? timestamp.seconds;

      if (typeof segundos !== 'number') return '—';

      fecha = new Date(segundos * 1000);

    } else {

      return '—';

    }

    if (!Number.isFinite(fecha.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat('es-CO', {

      timeZone: 'America/Bogota',

      day: '2-digit',

      month: '2-digit',

      year: 'numeric'

    }).format(fecha);

  }

  importeDevolucionPendiente(novedad: NovedadMonitorHttp): number | null {
    const registro = novedad as NovedadMonitorHttp & {
      estadoDevolucion?: string;
      valorDevolucionPendiente?: number;
    };
    const importe = registro.valorDevolucionPendiente;

    return registro.estadoDevolucion === 'PENDIENTE' &&
      typeof importe === 'number' && Number.isFinite(importe) && importe > 0
      ? importe
      : null;
  }

  verDetalle(
    novedad: NovedadMonitorHttp,
    plantilla: TemplateRef<unknown>
  ): void {

    if (this.cargandoDetalle) return;

    if (this.guardandoDevolucion) return;

    this.fechaDevolucion = '';
    this.referenciaDevolucion = '';
    this.errorDevolucion = '';
    this.seleccionada = null;
    this.cargandoDetalle = true;
    this.errorDetalle = '';

    this.modal.open(plantilla, {
      size: 'xl',
      centered: true,
      scrollable: true
    });

    this.api.obtener(novedad.id).subscribe({

      next: detalle => {

        this.seleccionada = detalle;
        this.cargandoDetalle = false;

      },

      error: error => {

        this.errorDetalle =
          error?.error?.message ??
          'No fue posible consultar la novedad.';

        this.cargandoDetalle = false;

      }

    });

  }

}
