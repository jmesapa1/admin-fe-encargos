import {
  Component,
  Input,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import type { PedidoFila } from
  'src/app/demo/pedidos/models/pedido-fila.model';

import type { EstadoAvanceHttp } from
  'src/app/services/seguimiento/avance-logistico-api.service';

import { AvanceLogisticoApiService } from
  'src/app/services/seguimiento/avance-logistico-api.service';

import { obtenerEstadoVisual } from
  'src/app/core/models/seguimiento/seguimiento-visual.constants';

@Component({
  selector: 'app-avance-logistico-api',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './avance-logistico-api.component.html'
})
export class AvanceLogisticoApiComponent {

  @Input({ required: true })
  fila!: PedidoFila;

  @Input({ required: true })
  destino!: EstadoAvanceHttp;

  readonly modal = inject(NgbActiveModal);

  private readonly api = inject(AvanceLogisticoApiService);

  readonly estadoVisual = obtenerEstadoVisual;

  confirmado = false;
  procesando = false;
  requiereActualizar = false;
  error = '';

  cerrar(): void {

    if (this.procesando) return;

    this.modal.dismiss(
      this.requiereActualizar
        ? 'ACTUALIZAR_MONITOR'
        : undefined
    );
  }

  confirmar(): void {

    if (!this.confirmado ||
        this.procesando ||
        this.requiereActualizar) return;

    this.procesando = true;
    this.error = '';

    this.api.avanzarPedido(
      this.fila.id,
      this.destino.estado
    ).subscribe({

      next: resultado => {
        this.procesando = false;
        this.modal.close(resultado);
      },

      error: error => {

        this.procesando = false;

        this.requiereActualizar =
          error.status === 409 ||
          error.status === 0 ||
          error.status >= 500;

        this.error = error.error?.message ||
          'No fue posible actualizar el seguimiento.';
      }
    });
  }
}
