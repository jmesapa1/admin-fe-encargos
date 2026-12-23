import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FullCalendarModule } from '@fullcalendar/angular';
import type { CalendarOptions, EventInput } from '@fullcalendar/core';
import esLocale from '@fullcalendar/core/locales/es';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subject, catchError, map, of, switchMap, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ESTADOS_SEGUIMIENTO } from 'src/app/core/models/seguimiento/seguimiento.constants';
import { DetallePedidoApiComponent } from '../modal/detalle-pedido-api/detalle-pedido-api.component';

const tiposEvento = {
  pedido: { nombre: 'Pedido realizado', color: '#2f6b42' },
  estimada: { nombre: 'Entrega estimada', color: '#805508' },
  limite: { nombre: 'Fecha límite', color: '#9f3436' }
} as const;
type TipoEvento = keyof typeof tiposEvento;

interface EventoPedido {
  pedidoId: string;
  numero: string;
  clienteNombre?: string | null;
  fecha: string;
  tipo: TipoEvento;
  pendiente: boolean;
  estado: string;
}

interface DatosCalendario {
  eventos: EventoPedido[];
  diasEstimados: number;
  diasHabilesMaximos: number;
}

interface Rango { desde: string; hasta: string }

@Component({
  standalone: true,
  imports: [FullCalendarModule],
  templateUrl: './calendario.component.html',
  styleUrl: './calendario.component.scss'
})
export class CalendarioComponent {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(NgbModal);
  private readonly consultas = new Subject<Rango>();
  private rango?: Rango;

  readonly tipos = tiposEvento;
  readonly filtroTipo = signal<TipoEvento | 'todos'>('todos');
  readonly filtroEstado = signal('todos');
  readonly datos = signal<DatosCalendario | null>(null);
  readonly cargando = signal(false);
  readonly error = signal(false);
  readonly estados = Object.entries(ESTADOS_SEGUIMIENTO);

  readonly eventos = computed<EventInput[]>(() => {
    const tipo = this.filtroTipo();
    const estado = this.filtroEstado();
    return (this.datos()?.eventos ?? [])
      .filter(evento => (tipo === 'todos' || evento.tipo === tipo) &&
        (estado === 'todos' || (estado === 'pendientes' ? evento.pendiente : evento.estado === estado)))
      .map(evento => ({
        id: evento.pedidoId + '-' + evento.tipo,
        title: ['#' + evento.numero, evento.clienteNombre, tiposEvento[evento.tipo].nombre]
          .filter(Boolean).join(' · '),
        start: evento.fecha,
        allDay: true,
        interactive: true,
        color: tiposEvento[evento.tipo].color,
        extendedProps: { pedidoId: evento.pedidoId }
      }));
  });

  readonly opciones: CalendarOptions = {
    plugins: [dayGridPlugin, listPlugin],
    initialView: 'dayGridMonth',
    locale: esLocale,
    firstDay: 1,
    height: 'auto',
    dayMaxEvents: 3,
    headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,listMonth' },
    buttonText: { month: 'Mes', list: 'Agenda' },
    datesSet: ({ startStr, endStr }) => {
      const rango = { desde: startStr.slice(0, 10), hasta: endStr.slice(0, 10) };
      queueMicrotask(() => this.consultar(rango));
    },
    eventDidMount: ({ event, el }) => {
      el.title = event.title;
    },
    eventClick: ({ event }) => this.abrirPedido(event.extendedProps['pedidoId'])
  };

  constructor() {
    this.consultas.pipe(
      switchMap(({ desde, hasta }) => this.http.get<{ success: boolean; data: DatosCalendario }>(
        environment.apiBaseUrl + '/calendario/pedidos',
        { params: { desde, hasta } }
      ).pipe(
        timeout(15_000),
        map(respuesta => respuesta.success && Array.isArray(respuesta.data?.eventos) ? respuesta.data : null),
        catchError(() => of(null))
      )),
      takeUntilDestroyed()
    ).subscribe(datos => {
      this.datos.set(datos);
      this.error.set(datos === null);
      this.cargando.set(false);
    });
  }

  cambiarTipo(valor: string): void {
    if (valor === 'todos' || valor === 'pedido' || valor === 'estimada' || valor === 'limite') {
      this.filtroTipo.set(valor);
    }
  }

  recargar(): void {
    if (this.rango) this.consultar(this.rango);
  }

  private consultar(rango: Rango): void {
    this.rango = rango;
    this.cargando.set(true);
    this.error.set(false);
    this.datos.set(null);
    this.consultas.next(rango);
  }

  private abrirPedido(id: unknown): void {
    if (typeof id !== 'string' || !id.trim()) return;
    const modal = this.modal.open(DetallePedidoApiComponent, {
      size: 'xl', centered: true, scrollable: true, ariaLabelledBy: 'detalle-pedido-api-title'
    });
    const detalle: DetallePedidoApiComponent = modal.componentInstance;
    detalle.pedidoId = id;
  }
}
