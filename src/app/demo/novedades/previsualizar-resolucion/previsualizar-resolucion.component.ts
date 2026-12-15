import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';

import {
  obtenerLogoMetodoPago
} from 'src/app/core/models/pagos/pago.constants';
import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import {
  ResolucionApiService,
  CancelacionPreview,
  PedidoReemplazo,
  ReemplazoPreview,
  SolicitudResolucionSimulada
} from './resolucion-api.service';

@Component({
  selector: 'app-previsualizar-resolucion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './previsualizar-resolucion.component.html'
})
export class PrevisualizarResolucionComponent implements OnInit {

  @Input() pedidoId = '';

  readonly activeModal = inject(NgbActiveModal);

  readonly logoMetodoPago = obtenerLogoMetodoPago;

  tieneFinanciacion(datos: CancelacionPreview): boolean {

    const financiados = ['ADDI', 'SISTECREDITO'];

    return (datos.pagos ?? []).some(pago =>
      pago.contabilizado &&
      pago.valorAplicado > 0 &&
      financiados.includes(pago.metodoPago)
    ) || (datos.creditosAplicados ?? []).some(credito =>
      credito.contabilizado &&
      (credito.metodosPagoOrigen ?? []).some(
        metodo => financiados.includes(metodo)
      )
    );
  }

  metodoTraslado(datos: CancelacionPreview): string | null {

    if (!datos.historialPagosCompleto) return null;

    const metodos = new Set(
      (datos.pagos ?? [])
        .filter(pago =>
          pago.contabilizado && pago.valorAplicado > 0
        )
        .map(pago => pago.metodoPago)
    );

    for (const credito of datos.creditosAplicados ?? []) {

      if (!credito.contabilizado) continue;

      if (!credito.metodoPagoOrigen) return null;

      metodos.add(credito.metodoPagoOrigen);
    }

    const lista = [...metodos];

    return lista.length === 1 &&
           lista[0] !== 'SIN_CLASIFICAR'
      ? lista[0]
      : null;
  }

  private readonly api = inject(ResolucionApiService);

  datos: CancelacionPreview | null = null;

  candidatos: PedidoReemplazo[] = [];

  reemplazo: ReemplazoPreview | null = null;

  operacion = 'CANCELAR';

  gestionDinero = 'DEVOLUCION';

  destinoId = '';

  cargando = true;

  cargandoCandidatos = false;

  cargandoReemplazo = false;

  error = '';

  errorDestino = '';

  private consultaDestino = 0;

  readonly resolucionHabilitada =
    environment.useEmulators && !environment.production;

  procesando = false;

  confirmarOperacion = false;

  errorResolucion = '';

  private solicitudId = '';

  private firmaSolicitud = '';

  get operacionElegible(): boolean {

    const d = this.datos;

    if (
      !this.resolucionHabilitada ||
      !d ||
      this.cargando ||
      this.cargandoReemplazo ||
      this.cargandoCandidatos ||
      !d.cancelacionDisponible ||
      !d.historialPagosCompleto ||
      d.compra.accion !== 'CANCELAR_COMPRA'
    ) return false;

    if (this.operacion === 'REEMPLAZAR') {

      return !!this.reemplazo &&
        this.reemplazo.destino.simulada === true &&
        this.reemplazo.destino.pedidoId === this.destinoId;

    }

    return d.compra.simulada === true && (
      d.notaCredito.valorAFavorCliente === 0 ||
      ['SALDO_A_FAVOR', 'DEVOLUCION'].includes(this.gestionDinero)
    );

  }

  async resolver(): Promise<void> {

    if (
      this.procesando ||
      !this.operacionElegible ||
      !this.confirmarOperacion ||
      !this.datos
    ) return;

    const datos = this.datos;
    const reemplazo = this.reemplazo;

    const esReemplazo = this.operacion === 'REEMPLAZAR';

    const gestionDinero = esReemplazo
      ? 'APLICAR_A_OTRO_PEDIDO'
      : datos.notaCredito.valorAFavorCliente > 0
        ? this.gestionDinero === 'DEVOLUCION'
          ? 'DEVOLUCION'
          : 'SALDO_A_FAVOR'
        : 'NINGUNA';

    const solicitudBase: Omit<
      SolicitudResolucionSimulada,
      'solicitudId'
    > = {
      operacion: esReemplazo
        ? 'REEMPLAZAR' as const
        : 'CANCELAR' as const,
      gestionDinero,
      destinoId: esReemplazo ? this.destinoId : null,
      confirmado: true as const,
      confirmarEntrega: false
    };

    const firma = JSON.stringify(solicitudBase);

    if (!this.solicitudId || this.firmaSolicitud !== firma) {

      this.solicitudId = crypto.randomUUID();
      this.firmaSolicitud = firma;

    }

    const solicitud: SolicitudResolucionSimulada = {
      solicitudId: this.solicitudId,
      ...solicitudBase
    };

    this.procesando = true;
    this.errorResolucion = '';

    try {

      const simulacion = await firstValueFrom(
        this.api.simularResolucion(
          datos.novedadId,
          solicitud
        )
      );

      const plan = simulacion.plan;

      if (
        plan.pedidoOriginal.valorVenta !== datos.venta.total ||
        plan.pedidoOriginal.totalPagado !== datos.venta.totalPagado ||
        plan.pedidoOriginal.saldoOriginal !== datos.venta.saldo ||
        plan.notaCredito.valorTotal !== datos.notaCredito.valorTotal ||
        (
          gestionDinero === 'DEVOLUCION' &&
          (
            plan.notaCredito.valorDevolucionPendiente !==
              datos.notaCredito.valorAFavorCliente ||
            plan.notaCredito.saldoRestante !== 0
          )
        ) ||
        (
          esReemplazo &&
          (
            !reemplazo ||
            !plan.pedidoDestino ||
            plan.pedidoDestino.total !== reemplazo.destino.total ||
            plan.pedidoDestino.saldoAnterior !== reemplazo.destino.saldo ||
            plan.pedidoDestino.saldoPrevisto !== reemplazo.traslado.saldoNuevoPedido ||
            plan.notaCredito.valorTrasladar !== reemplazo.traslado.valorAplicar ||
            plan.notaCredito.saldoRestante !== reemplazo.traslado.saldoAFavorRestante
          )
        )
      ) {

        this.errorResolucion =
          'La informacion financiera cambio. Cierra y vuelve a abrir el modal.';

        return;

      }

      const resultado = simulacion.aplicada
        ? simulacion
        : await firstValueFrom(
            this.api.aplicarResolucionSimulada(
              datos.novedadId,
              this.solicitudId
            )
          );

      if (!resultado.aplicada) {

        this.errorResolucion =
          'No se confirmo la aplicacion de la resolucion.';

        return;

      }

      this.activeModal.close({
        resuelta: true,
        notaCreditoId: resultado.notaCreditoId,
        pedidoDestinoId: resultado.pedidoDestinoId
      });

    } catch (error: any) {

      this.errorResolucion =
        error?.error?.message ??
        'No fue posible confirmar la resolucion. Puedes volver a intentar.';

    } finally {

      this.procesando = false;

    }

  }


  ngOnInit(): void {

    this.api.previsualizar(this.pedidoId).subscribe({

      next: datos => {

        this.datos = datos;

        this.cargando = false;

      },

      error: error => {

        this.error =
          error?.error?.message ??
          'No fue posible consultar el pedido.';

        this.cargando = false;

      }

    });

  }

  cambiarOperacion(operacion: string): void {

    if (this.procesando) return;

    this.confirmarOperacion = false;
    this.errorResolucion = '';

    this.operacion = operacion;

    if (operacion === 'REEMPLAZAR') {

      this.cargarCandidatos();

    } else {

      this.consultaDestino++;
      this.destinoId = '';
      this.reemplazo = null;
      this.errorDestino = '';
      this.cargandoReemplazo = false;

    }

  }

  cargarCandidatos(): void {

    if (this.cargandoCandidatos) return;

    this.cargandoCandidatos = true;

    this.errorDestino = '';

    this.api.candidatos(this.pedidoId).subscribe({

      next: candidatos => {

        this.candidatos = candidatos;

        this.cargandoCandidatos = false;

      },

      error: error => {

        this.errorDestino =
          error?.error?.message ??
          'No fue posible consultar los candidatos.';

        this.cargandoCandidatos = false;

      }

    });

  }

  seleccionarDestino(id: string): void {

    if (this.procesando) return;

    this.confirmarOperacion = false;
    this.errorResolucion = '';

    const consulta = ++this.consultaDestino;

    this.destinoId = id;

    this.reemplazo = null;

    this.errorDestino = '';

    this.cargandoReemplazo = false;

    if (!id) return;

    this.cargandoReemplazo = true;

    this.api.previsualizarReemplazo(
      this.pedidoId,
      id
    ).subscribe({

      next: resultado => {

        if (consulta !== this.consultaDestino) return;

        this.reemplazo = resultado;

        this.datos = resultado.cancelacion;

        this.cargandoReemplazo = false;

      },

      error: error => {

        if (consulta !== this.consultaDestino) return;

        this.errorDestino =
          error?.error?.message ??
          'No fue posible consultar el reemplazo.';

        this.cargandoReemplazo = false;

      }

    });

  }

}
