import { NotificacionesService } from 'src/app/core/notificaciones/notificaciones.service';
import type { TemplateRef } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DetallePedidoApiComponent } from '../modal/detalle-pedido-api/detalle-pedido-api.component';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse, HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';

interface SaldoCuenta {
  id: string;
  nombre: string;
  disponible: boolean;
  saldo: number | null;
  moneda: string;
}

interface Movimiento {
  id: string;
  fecha: string;
  tipo: 'in' | 'out';
  valor: number;
  cuentaId: string;
  cuenta: string;
  concepto: string;
  cliente?: string;
  pedidosAsociados?: string[];
  facturasAsociadas?: string[];
  comprasAsociadas?: {
    id: string;
    numero: string;
    referencia: string;
    pedidoId: string | null;
  }[];
  detalle: string;
  detalleObligacion?: string;
}

@Component({
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ingresos-gastos.component.html',
  styles: [`
    @media (max-width: 767.98px) {
      .saldo-cuenta-importe {
        display: block;
        font-size: clamp(.9rem, 3.7vw, 1.2rem);
        overflow-wrap: anywhere;
      }
    }
  `]
})
export class IngresosGastosComponent {
  private readonly http = inject(HttpClient);
  readonly notificaciones = inject(NotificacionesService);
  private readonly modales = inject(NgbModal);

  abrirPedido(id: string): void {
    const modal = this.modales.open(DetallePedidoApiComponent, {
      size: 'xl',
      centered: true,
      scrollable: true,
      ariaLabelledBy: 'detalle-pedido-api-title'
    });
    const detalle: DetallePedidoApiComponent = modal.componentInstance;
    detalle.pedidoId = id;
  }

  readonly mes = signal(new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric', month: '2-digit', timeZone: 'America/Bogota'
  }).format(new Date()));
  readonly movimientos = signal<Movimiento[]>([]);
  readonly tipo = signal('');
  readonly cuenta = signal('');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly cuentas = computed(() => [...new Map(
    this.movimientos().filter(m => m.cuentaId).map(m => [m.cuentaId, m.cuenta])
  )]);
  readonly visibles = computed(() => this.movimientos().filter(m =>
    (!this.tipo() || m.tipo === this.tipo()) &&
    (!this.cuenta() || m.cuentaId === this.cuenta())
  ));

  readonly saldos = signal<SaldoCuenta[]>([]);
  readonly cargandoSaldos = signal(false);
  readonly errorSaldos = signal('');
  readonly consultadoEn = signal<string | null>(null);

  async consultarSaldos(): Promise<void> {
    if (this.cargandoSaldos()) return;
    this.cargandoSaldos.set(true);
    this.errorSaldos.set('');

    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        consultadoEn: string;
        data: SaldoCuenta[];
      }>(environment.apiBaseUrl + '/ingresos-gastos/cuentas').pipe(timeout(15000)));

      if (!respuesta.success || !Array.isArray(respuesta.data)) throw new Error();
      this.saldos.set(respuesta.data);
      this.consultadoEn.set(respuesta.consultadoEn);
    } catch {
      this.errorSaldos.set('No se pudieron actualizar los saldos en Alegra.');
    } finally {
      this.cargandoSaldos.set(false);
    }
  }

  readonly movimientosDemo = environment.useEmulators && !environment.production;
  readonly tipoNuevo = signal<'in' | 'out'>('in');
  readonly cuentaMovimiento = signal('');
  readonly cuentasRegistro = [
    { id: '17', nombre: 'Nequi' },
    { id: '2', nombre: 'Bancolombia' },
    { id: '1', nombre: 'Efectivo' }
  ];
  readonly conceptosRegistro = computed(() => {
    const reajuste = { id: 'reajuste-demo', nombre: 'Reajuste' };
    const ingresos = [
      { id: '5156', nombre: 'Ajustes por aproximaciones en cálculos' }
    ];
    return this.tipoNuevo() === 'in' ? (this.movimientosDemo ? [reajuste] : ingresos) : [
      { id: '5297', nombre: 'Domicilios y envíos locales' },
      { id: '5298', nombre: 'Caja de EE. UU.' },
      { id: '5299', nombre: 'Gastos operativos' },
      { id: '5300', nombre: 'Gastos personales · Julián' },
      ...(this.movimientosDemo ? [reajuste] : [])
    ];
  });
  readonly guardandoMovimiento = signal(false);
  readonly errorMovimiento = signal('');
  private solicitudMovimiento = '';

  fechaDeHoy(): string {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date());
  }

  abrirCrearMovimiento(tipo: 'in' | 'out', plantilla: TemplateRef<unknown>): void {
    this.tipoNuevo.set(tipo);
    this.cuentaMovimiento.set('');
    this.solicitudMovimiento = crypto.randomUUID();
    this.modales.open(plantilla, {
      centered: true,
      ariaLabelledBy: 'titulo-crear-movimiento',
      beforeDismiss: () => !this.guardandoMovimiento()
    });
    this.errorMovimiento.set('');
  }

  async guardarMovimientoDemo(
    fecha: string, cuentaId: string, conceptoId: string, monto: string,
    detalle: string, modal: { close(): void }
  ): Promise<void> {
    if (this.guardandoMovimiento() || this.cargando()) return;
    const real = !this.movimientosDemo;
    const tipo = this.tipoNuevo();
    const texto = monto.trim().replace(/^[$]\\s*/, '');
    const valor = Number(texto.replace(/[.]/g, ''));
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:[.][0-9]{3})+)$/.test(texto) ||
        !Number.isSafeInteger(valor) || valor <= 0 || !detalle.trim()) {
      this.errorMovimiento.set('Ingresa un monto positivo en pesos y el detalle.');
      return;
    }

    const cuenta = this.cuentasRegistro.find(opcion => opcion.id === cuentaId);
    const concepto = this.conceptosRegistro().find(opcion => opcion.id === conceptoId);
    if (!cuenta || !concepto) {
      this.errorMovimiento.set('Selecciona la cuenta y el concepto.');
      return;
    }

    if (real) {
      const importe = '$ ' + valor.toLocaleString('es-CO', { useGrouping: true });
      const confirmar = window.confirm(
        `¿Registrar este ${tipo === 'in' ? 'ingreso' : 'egreso'} en Alegra?`
        + '\n' + importe + ' · ' + cuenta.nombre
        + '\n' + concepto.nombre + ' · ' + fecha
        + '\n' + detalle.trim()
      );
      if (!confirmar) return;
    }

    this.guardandoMovimiento.set(true);
    this.errorMovimiento.set('');
    try {
      await firstValueFrom(this.http.post(
        environment.apiBaseUrl + (real
          ? (tipo === 'in' ? '/ingresos-gastos/ingresos' : '/ingresos-gastos/egresos')
          : '/ingresos-gastos/movimientos-demo'),
        { tipo, fecha, cuentaId, conceptoId, valor, detalle,
          solicitudId: this.solicitudMovimiento }
      ).pipe(timeout(15000)));
      modal.close();
      this.mes.set(fecha.slice(0, 7));
      this.tipo.set('');
      this.cuenta.set('');
      await this.consultar();
      if (real) void this.consultarSaldos();
    } catch (error: unknown) {
      const respuesta = error as { error?: { message?: string } };
      this.errorMovimiento.set(respuesta.error?.message ?? 'No se pudo confirmar el guardado. Puedes reintentar desde este popup.');
    } finally {
      this.guardandoMovimiento.set(false);
    }
  }

  ngOnInit(): void {
    void this.consultarSaldos();
    void this.consultar();
  }

  readonly eliminandoPago = signal('');

  puedeEliminarSimulado(id: string): boolean {
    return /^(DEMO-MOV-|DEMO-OBL-|MOCK-)[a-f0-9-]{36}$/i.test(id);
  }

  puedeEliminarPago(id: string): boolean {
    return this.movimientosDemo
      ? this.puedeEliminarSimulado(id)
      : /^[1-9][0-9]{0,99}$/.test(id);
  }

  async eliminarPago(movimiento: Movimiento): Promise<void> {
    if (this.eliminandoPago() || !this.puedeEliminarPago(movimiento.id)) return;
    const monto = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' })
      .format(movimiento.valor);
    if (!window.confirm(`${this.movimientosDemo ? '¿Eliminar pago simulado?' : '¿Eliminar definitivamente este pago en Alegra?'}\n${monto} · ${movimiento.cuenta} · ${movimiento.fecha}`)) return;

    this.eliminandoPago.set(movimiento.id);
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(this.http.post<{ success: boolean; message?: string }>(
        environment.apiBaseUrl + '/ingresos-gastos/movimientos/' +
          encodeURIComponent(movimiento.id) + (this.movimientosDemo ? '/eliminar-demo' : '/eliminar'),
        { confirmar: true }
      ).pipe(timeout(15000)));
      if (!respuesta.success) throw new Error(respuesta.message);
      this.notificaciones.mostrar({
        tipo: 'exito',
        titulo: this.movimientosDemo ? 'Pago simulado eliminado' : 'Pago eliminado',
        mensaje: respuesta.message || `Se eliminó el comprobante #${movimiento.id}.`
      });
      await this.consultar();
      if (!this.movimientosDemo) void this.consultarSaldos();
    } catch (error) {
      const mensaje = error instanceof HttpErrorResponse ? error.error?.message : null;
      this.notificaciones.mostrar({
        tipo: 'advertencia',
        titulo: 'Eliminación sin confirmar',
        mensaje: typeof mensaje === 'string' && mensaje.trim()
          ? mensaje
          : 'No se pudo confirmar la eliminación. Actualiza los movimientos.'
      });
    } finally {
      this.eliminandoPago.set('');
    }
  }

  async consultar(): Promise<void> {
    if (this.cargando() || !this.mes()) return;

    this.cargando.set(true);
    this.error.set('');
    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean; data: Movimiento[];
      }>(environment.apiBaseUrl + '/ingresos-gastos/movimientos', {
        params: { mes: this.mes() }
      }).pipe(timeout(15000)));
      if (!respuesta.success || !Array.isArray(respuesta.data)) throw new Error();
      this.movimientos.set(respuesta.data);
      if (!respuesta.data.some(m => m.cuentaId === this.cuenta())) this.cuenta.set('');
    } catch {
      this.error.set('No se pudieron cargar los movimientos. Intenta actualizar.');
    } finally {
      this.cargando.set(false);
    }
  }
}
