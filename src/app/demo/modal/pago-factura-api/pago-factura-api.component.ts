import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';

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

interface NotaSaldoDisponible {
  notaCreditoId: string;
  numeroNotaCredito: string;
  facturaOrigenId: string;
  saldoDisponible: number;
  maximoAplicable: number;
}

interface AplicacionSaldoSimulada {
  pedidoId: string;
  notaCreditoId: string;
  aplicacionId: string;
  valor: number;
  saldoPedido: number;
  saldoDisponibleNota: number;
}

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
        if (this.facturaDisponible) {
          void this.consultarSaldoAFavor();
        }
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

    if (this.solicitudSaldo) {
      return;
    }
    if (this.modoSaldo) {
      this.modoSaldo = false;
      this.importeSaldo.reset();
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
    if (this.modoSaldo) {
      void this.confirmarSaldoAFavor();
      return;
    }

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

  private readonly http = inject(HttpClient);
  readonly saldoSimuladoHabilitado = environment.useEmulators && !environment.production;
  readonly notaElegida = new FormControl('', { nonNullable: true });
  readonly importeSaldo = this.formulario.controls.valorPago;
  modoSaldo = false;
  consultandoSaldo = false;
  aplicandoSaldo = false;
  errorSaldo = '';
  saldoConsultado = 0;
  notasDisponibles: NotaSaldoDisponible[] = [];
  solicitudSaldo: { notaCreditoId: string; solicitudId: string; valor: number } | null = null;

  private get urlSaldo(): string {
    return `${environment.apiBaseUrl}/pedidos/${encodeURIComponent(this.pedidoId)}/saldos-a-favor`;
  }

  get notaSeleccionada(): NotaSaldoDisponible | undefined {
    return this.notasDisponibles.find(nota => nota.notaCreditoId === this.notaElegida.value);
  }

  get importeSaldoValido(): boolean {
    const valor = this.importeSaldo.value;
    const nota = this.notaSeleccionada;
    return !!nota && valor !== null && Number.isSafeInteger(valor) &&
      valor > 0 && valor <= Math.min(nota.maximoAplicable, this.saldo);
  }

  async consultarSaldoAFavor(): Promise<void> {
    if (!this.saldoSimuladoHabilitado || !this.facturaDisponible ||
        this.envio.bloqueado || this.consultandoSaldo || this.solicitudSaldo) {
      return;
    }
    this.consultandoSaldo = true;
    this.errorSaldo = '';
    this.notasDisponibles = [];
    this.notaElegida.reset();

    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: { saldoPedido: number; notas: NotaSaldoDisponible[] };
      }>(this.urlSaldo).pipe(timeout(15000)));

      if (!respuesta.success || !Array.isArray(respuesta.data?.notas)) {
        throw new Error('Respuesta de consulta inválida');
      }
      this.saldoConsultado = respuesta.data.saldoPedido;
      this.notasDisponibles = respuesta.data.notas;

    } catch {
      this.errorSaldo = 'No pudimos consultar el saldo a favor. Intenta consultar de nuevo.';
    } finally {
      this.consultandoSaldo = false;
    }
  }

  seleccionarSaldoAFavor(): void {
    if (this.consultandoSaldo || this.solicitudSaldo || this.envio.bloqueado ||
        this.modoSaldo || !this.notasDisponibles.length) {
      return;
    }

    this.modoSaldo = true;
    this.formulario.controls.metodoPago.reset();
    const [notaUnica] = this.notasDisponibles;
    this.notaElegida.setValue(this.notasDisponibles.length === 1 ? notaUnica.notaCreditoId : '');
    this.completarImporteSaldo();
  }

  completarImporteSaldo(): void {
    const nota = this.notaSeleccionada;
    this.importeSaldo.setValue(nota ? Math.min(nota.maximoAplicable, this.saldo) : null);
  }

  async confirmarSaldoAFavor(): Promise<void> {
    if (!this.saldoSimuladoHabilitado || !this.modoSaldo || this.consultandoSaldo ||
        this.aplicandoSaldo || !this.facturaDisponible || this.envio.bloqueado) {
      return;
    }
    if (!this.solicitudSaldo) {
      const nota = this.notaSeleccionada;
      const valor = this.importeSaldo.value;
      if (!nota || valor === null || !this.importeSaldoValido) {
        return;
      }
      this.solicitudSaldo = {
        notaCreditoId: nota.notaCreditoId,
        solicitudId: crypto.randomUUID(),
        valor
      };
      this.notaElegida.disable();
      this.importeSaldo.disable();
    }

    const solicitud = this.solicitudSaldo;
    this.aplicandoSaldo = true;
    this.errorSaldo = '';
    try {
      const respuesta = await firstValueFrom(this.http.post<{
        success: boolean;
        data: AplicacionSaldoSimulada;
      }>(`${this.urlSaldo}/aplicar-simulado`, {
        ...solicitud,
        confirmado: true
      }).pipe(timeout(15000)));

      const resultado = respuesta.data;
      if (!respuesta.success || !resultado?.aplicacionId ||
          resultado.pedidoId !== this.pedidoId ||
          resultado.notaCreditoId !== solicitud.notaCreditoId ||
          resultado.valor !== solicitud.valor) {
        throw new Error('Respuesta de aplicación inválida');
      }
      this.modal.close(resultado);
    } catch {
      this.errorSaldo = 'No pudimos confirmar el resultado. Reintenta la misma solicitud para evitar duplicados.';
    } finally {
      this.aplicandoSaldo = false;
    }
  }

  cerrar(): void {
    if (this.aplicandoSaldo) {
      return;
    }
    if (this.solicitudSaldo) {
      this.modal.dismiss('SALDO_REQUIERE_VERIFICACION');
      return;
    }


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
