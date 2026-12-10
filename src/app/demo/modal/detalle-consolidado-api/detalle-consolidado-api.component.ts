import {
  Component,
  Input,
  OnInit,
  DestroyRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  NgbActiveModal,
  NgbModal
} from '@ng-bootstrap/ng-bootstrap';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import { ConsolidadosApiService }
  from 'src/app/services/consolidados/consolidados-api.service';

import type { ConsolidadoDetalleHttp }
  from 'src/app/core/models/consolidados/consolidado-listado.model';

import { fechaHttpADate }
  from 'src/app/core/models/common/fecha.model';

import { obtenerEstadoVisual }
  from 'src/app/core/models/seguimiento/seguimiento-visual.constants';

import { DetallePedidoApiComponent }
  from '../detalle-pedido-api/detalle-pedido-api.component';

@Component({
  selector: 'app-detalle-consolidado-api',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './detalle-consolidado-api.component.html'
})
export class DetalleConsolidadoApiComponent implements OnInit {

  @Input({ required: true })
  consolidadoId!: string;

  @Input()
  onActualizado: (() => void) | null = null;

  readonly modal = inject(NgbActiveModal);

  private readonly api =
    inject(ConsolidadosApiService);

  private readonly modalService =
    inject(NgbModal);

  private readonly destroyRef =
    inject(DestroyRef);

  readonly convertirFecha = fechaHttpADate;
  readonly estadoVisual = obtenerEstadoVisual;

  detalle: ConsolidadoDetalleHttp | null = null;

  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {

    if (this.cargando) return;

    this.cargando = true;
    this.error = '';

    this.api
      .obtenerDetalleConsolidadoGC(
        this.consolidadoId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: detalle => {

          this.detalle = detalle;
          this.cargando = false;
        },

        error: error => {

          this.error = error?.error?.message ??
            'No fue posible consultar el consolidado.';

          this.cargando = false;
        }
      });
  }

  etiquetaEstado(estado: string): string {

    const estados: Record<string, string> = {

      PENDIENTE_SINCRONIZACION:
        'Pendiente sincronizacion',

      EN_TRANSITO:
        'En transito',

      ENTREGADO_DESTINO:
        'Entregado destino',
    };

    return estados[estado] ?? estado;
  }

  abrirPedido(pedidoId: string | null): void {

    if (!pedidoId) return;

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
      this.cargar();
      this.onActualizado?.();
    };
  }
}
