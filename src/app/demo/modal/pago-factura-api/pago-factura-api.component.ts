import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { CurrencyMaskModule } from 'ng2-currency-mask';

import { PaymentSubmission } from 'src/app/shared/payment-submission';

import { PedidosApiService } from
  'src/app/services/pedidos/pedidos-api.service';

import type {
  PedidoHttp,
  RegistrarAbonoHttpResponse
} from 'src/app/core/models/http/http.model';

import {
  METODOS_PAGO_CLIENTE,
  esMetodoPagoCliente,
  obtenerLogoMetodoPago
} from 'src/app/core/models/pagos/pago.constants';

import type {
  MetodoPagoCliente
} from 'src/app/core/models/pagos/pago.constants';

@Component({
  selector: 'app-pago-factura-api',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CurrencyMaskModule
  ],
  templateUrl: './pago-factura-api.component.html',
  styleUrls: ['./pago-factura-api.component.scss']
})
export class PagoFacturaApiComponent implements OnInit {

  @Input() pedidoId = '';

  private readonly api = inject(PedidosApiService);
  private readonly modal = inject(NgbActiveModal);

  readonly envio = new PaymentSubmission();
  readonly logoMetodoPago = obtenerLogoMetodoPago;

  readonly metodos: readonly MetodoPagoCliente[] = [
    'TRANSFERENCIA',
    'EFECTIVO',
    'TARJETA_CREDITO',
    'ADDI',
    'SISTECREDITO'
  ];

  readonly nombresMetodos = METODOS_PAGO_CLIENTE;

  readonly opcionesMoneda = {
    prefix: '$ ',
    thousands: '.',
    decimal: ',',
    precision: 0,
    allowNegative: false,
    align: 'left'
  };

  readonly formulario = new FormGroup({
    valorPago: new FormControl<number | null>(
      null,
      [Validators.required, Validators.min(1)]
    ),
    metodoPago: new FormControl<MetodoPagoCliente | null>(
      null,
      Validators.required
    )
  });

  pedido: PedidoHttp | null = null;
  cargando = false;
  errorCarga: string | null = null;

  ngOnInit(): void {
    this.cargarPedido();
  }

  cargarPedido(): void {

    if (this.cargando || this.envio.bloqueado) {
      return;
    }

    if (!this.pedidoId.trim()) {
      this.errorCarga = 'Identificador de pedido no valido.';
      return;
    }

    this.cargando = true;
    this.errorCarga = null;
    this.pedido = null;

    this.api.obtenerPedido(this.pedidoId).subscribe({
      next: pedido => {
        this.cargando = false;

        if (pedido.alegraId !== this.pedidoId) {
          this.errorCarga =
            'El pedido recibido no corresponde al solicitado.';
          return;
        }

        this.pedido = pedido;

        this.formulario.reset({
          valorPago: null,
          metodoPago: null
        });

        this.formulario.controls.valorPago.setValidators([
          Validators.required,
          Validators.min(1),
          Validators.max(pedido.factura.saldo)
        ]);

        this.formulario.controls.valorPago.updateValueAndValidity();
      },
      error: () => {
        this.cargando = false;
        this.errorCarga =
          'No fue posible consultar el pedido.';
      }
    });
  }

  get saldo(): number {
    return this.pedido?.factura.saldo ?? 0;
  }

  get valorPago(): number {
    return this.formulario.controls.valorPago.value ?? 0;
  }

  get saldoRestante(): number {
    return Math.max(0, this.saldo - this.valorPago);
  }

  get facturaDisponible(): boolean {
    return (
      this.pedido !== null &&
      this.pedido.factura.estado === 'open' &&
      Number.isFinite(this.saldo) &&
      this.saldo > 0
    );
  }

  get valorValido(): boolean {
    return (
      Number.isSafeInteger(this.valorPago) &&
      this.valorPago > 0 &&
      this.valorPago <= this.saldo
    );
  }

  get puedeRegistrar(): boolean {
    return (
      this.facturaDisponible &&
      this.formulario.valid &&
      this.valorValido &&
      esMetodoPagoCliente(
        this.formulario.controls.metodoPago.value
      ) &&
      !this.cargando &&
      !this.envio.bloqueado
    );
  }

  seleccionarMetodo(metodo: MetodoPagoCliente): void {
    if (this.envio.bloqueado || !this.facturaDisponible) {
      return;
    }

    this.formulario.controls.metodoPago.setValue(metodo);
  }

  pagarSaldo(): void {
    if (this.envio.bloqueado || !this.facturaDisponible) {
      return;
    }

    this.formulario.controls.valorPago.setValue(this.saldo);
  }

  registrarAbono(): void {

    if (!this.puedeRegistrar) {
      return;
    }

    const metodoPago =
      this.formulario.controls.metodoPago.value;

    const valorPago = this.valorPago;

    if (!esMetodoPagoCliente(metodoPago)) {
      return;
    }

    this.formulario.disable();

    this.envio.enviar<RegistrarAbonoHttpResponse>(
      () => this.api.registrarAbono(this.pedidoId, {
        valorPago,
        metodoPago
      }),
      respuesta => {
        this.modal.close(respuesta.data);
      },
      respuesta => (
        respuesta?.success === true &&
        respuesta.data?.pedidoId === this.pedidoId &&
        respuesta.data?.pedido?.alegraId === this.pedidoId &&
        respuesta.data?.valorPagado === valorPago &&
        Boolean(respuesta.data?.pagoId)
      )
    );
  }

  cerrar(): void {

    if (this.envio.enviando) {
      return;
    }

    if (this.envio.error) {
      this.modal.dismiss('PAGO_REQUIERE_VERIFICACION');
      return;
    }

    this.modal.dismiss('CANCELADO');
  }
}
