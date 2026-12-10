
import {
  Component,
  Input,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { ComprasApiService } from
  'src/app/services/compras/compras-api.service';

import type { CompraHttp } from
  'src/app/core/models/http/http.model';

@Component({
  selector: 'app-realizar-compra-api',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './realizar-compra-api.component.html',
  styleUrls: ['./realizar-compra-api.component.scss']
})
export class RealizarCompraApiComponent {

  @Input({ required: true })
  compra!: CompraHttp;

  @Input()
  pedidoId = '';

  readonly modal = inject(NgbActiveModal);

  private readonly comprasApi =
    inject(ComprasApiService);

  readonly mediosPago = [
    { id: '26', nombre: 'TARJETA CREDITO BLACK BANCOLOMBIA' },
    { id: '19', nombre: 'FALABELLA' },
    { id: '17', nombre: 'NEQUI' },
    { id: '12', nombre: 'NU' },
    { id: '2', nombre: 'BANCOLOMBIA' },
    { id: '13', nombre: 'POPULAR' }
  ];

  idMedioPago = '';
  confirmado = false;
  procesando = false;
  requiereVerificacion = false;
  error = '';

  get puedePagar(): boolean {
    return Boolean(
      this.compra &&
      this.compra.factura.saldo > 0 &&
      this.compra.factura.estado === 'open' &&
      this.compra.estadoAdquisicion === 'PENDIENTE_COMPRA' &&
      this.mediosPago.some(
        medio => medio.id === this.idMedioPago
      ) &&
      this.confirmado &&
      !this.procesando &&
      !this.requiereVerificacion
    );
  }

  cerrar(): void {
    if (!this.procesando) {
      this.modal.dismiss(
        this.requiereVerificacion
          ? 'PAGO_REQUIERE_VERIFICACION'
          : undefined
      );
    }
  }

  realizarCompra(): void {

    if (!this.puedePagar) return;

    this.procesando = true;
    this.error = '';

    this.comprasApi.pagarCompra(
      this.compra.alegraId,
      {
        idMedioPago: this.idMedioPago
      }
    ).subscribe({

      next: resultado => {

        this.procesando = false;

        if (resultado.saldoActual !== 0) {
          this.requiereVerificacion = true;
          this.error =
            'No se pudo confirmar el pago total.';
          return;
        }

        this.modal.close(resultado);
      },

      error: error => {

        this.procesando = false;

        this.requiereVerificacion =
          error.status === 0 ||
          error.status >= 500;

        this.error = this.requiereVerificacion
          ? 'Verifica el resultado del pago antes de intentarlo nuevamente.'
          : error.error?.message ||
            'No fue posible realizar la compra.';
      }
    });
  }
}
