import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, Injector, runInInjectionContext, signal, TemplateRef } from '@angular/core';
import { collection, Firestore, onSnapshot, orderBy, query, where } from '@angular/fire/firestore';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';

interface Obligacion {
  id: string;
  factura: string;
  proveedor: string;
  vencimiento: string | null;
  fecha?: string | null;
  total: number | null;
  abonado: number | null;
  saldo: number | null;
  progreso: number | null;
}

interface RespuestaMensual {
  success: boolean;
  data?: { resumenGerencial?: { obligaciones: Obligacion[]; obligacionesPendientes?: Obligacion[] } };
}

@Component({
  standalone: true,
  imports: [CommonModule],
  templateUrl: './obligaciones-mensuales.component.html',
  styleUrls: ['./obligaciones-mensuales.component.scss']
})
export class ObligacionesMensualesComponent {
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);
  private detenerEscucha?: () => void;
  private readonly formato = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0
  });

  readonly mes = signal(new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit'
  }).format(new Date()));
  readonly obligaciones = signal<Obligacion[]>([]);
  readonly pendientes = signal<Obligacion[]>([]);
  readonly totalesMes = computed(() => {
    const obligaciones = this.obligaciones();
    const sumar = (campo: 'total' | 'abonado' | 'saldo'): number | null => {
      let centavos = 0;
      for (const obligacion of obligaciones) {
        const valor = obligacion[campo];
        if (valor === null) return null;
        centavos += Math.round(valor * 100);
      }
      return centavos / 100;
    };

    return { total: sumar('total'), abonado: sumar('abonado'), saldo: sumar('saldo') };
  });
  readonly totalPendiente = computed(() =>
    [...this.obligaciones(), ...this.pendientes()]
      .reduce((total, obligacion) => total + Math.round((obligacion.saldo ?? 0) * 100), 0) / 100
  );
  readonly cargando = signal(false);
  readonly error = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.detenerEscucha?.());
  }

  ngOnInit(): void {
    void this.consultar();
  }

  async consultar(): Promise<void> {
    const mes = this.mes();
    if (this.cargando() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return;

    this.cargando.set(true);
    this.error.set('');
    this.obligaciones.set([]);
    this.pendientes.set([]);
    if (!environment.useEmulators) {
      this.escucharObligaciones(mes);
      return;
    }

    try {
      const respuesta = await firstValueFrom(this.http.get<RespuestaMensual>(
        environment.apiBaseUrl + '/dashboard/mensual', { params: { mes } }
      ).pipe(timeout(15000)));
      const obligaciones = respuesta.data?.resumenGerencial?.obligaciones;
      if (!respuesta.success || !Array.isArray(obligaciones)) {
        this.error.set('El servidor no devolvió las obligaciones del mes.');
        return;
      }
      this.obligaciones.set(obligaciones);
      this.pendientes.set(respuesta.data?.resumenGerencial?.obligacionesPendientes ?? []);
    } catch {
      this.error.set('No se pudieron consultar las obligaciones. Intenta actualizar.');
    } finally {
      this.cargando.set(false);
    }
  }

  private escucharObligaciones(mes: string): void {
    this.detenerEscucha?.();
    this.detenerEscucha = undefined;
    if (mes < '2026-12') {
      this.cargando.set(false);
      return;
    }

    const mostrarError = () => {
      this.error.set('No se pudieron leer las obligaciones en Firestore. Intenta actualizar.');
      this.cargando.set(false);
    };

    try {
      this.detenerEscucha = runInInjectionContext(this.injector, () => {
        const firestore = inject(Firestore);
        const consulta = query(
          collection(firestore, 'obligaciones_mensuales'),
          where('fecha', '>=', '2026-12-01'),
          where('fecha', '<=', mes + '-31'),
          orderBy('fecha', 'desc')
        );

        return onSnapshot(consulta, snapshot => {
          const delMes: Obligacion[] = [];
          const pendientes: Obligacion[] = [];
          const importe = (valor: unknown): number | null =>
            typeof valor === 'number' && Number.isFinite(valor) && valor >= 0
              ? Math.round(valor * 100) / 100 : null;

          for (const doc of snapshot.docs) {
            const dato = doc.data();
            const factura = dato['factura'];
            const fecha = dato['fecha'];
            if (dato['simulada'] === true || dato['simulado'] === true ||
                dato['facturaSimulada'] === true || dato['resolucionSimulada'] === true ||
                dato['seguimiento']?.estado === 'CANCELADO' ||
                typeof fecha !== 'string' ||
                !['open', 'closed'].includes(String(factura?.estado ?? '').toLowerCase())) continue;

            const total = importe(factura.total);
            const abonado = importe(factura.totalPagado);
            const saldo = importe(factura.saldo);
            const vencimiento = dato['vencimiento'] ?? factura.vencimiento;
            const obligacion: Obligacion = {
              id: doc.id,
              factura: String(factura.numero ?? doc.id),
              proveedor: String(factura.proveedorNombre ?? 'Proveedor sin identificar'),
              fecha,
              vencimiento: typeof vencimiento === 'string' ? vencimiento : null,
              total,
              abonado,
              saldo,
              progreso: total && abonado !== null
                ? Math.min(100, Math.round(100 * abonado / total)) : null
            };

            if (fecha.startsWith(mes + '-')) delMes.push(obligacion);
            else if (saldo !== null && saldo > 0) pendientes.push(obligacion);
          }

          this.obligaciones.set(delMes);
          this.pendientes.set(pendientes);
          this.error.set('');
          this.cargando.set(false);
        }, mostrarError);
      });
    } catch {
      mostrarError();
    }
  }

  private readonly formatoMesEmision = new Intl.DateTimeFormat('es-CO', {
    month: 'long', year: 'numeric', timeZone: 'UTC'
  });

  mesEmisionPendiente(fecha?: string | null): string | null {
    const mes = fecha?.slice(0, 7);
    if (!mes || !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(mes)) return null;
    return this.formatoMesEmision.format(new Date(mes + '-01T00:00:00Z'));
  }

  private readonly modales = inject(NgbModal);
  private modalAbono?: NgbModalRef;
  private solicitudAbono = '';
  readonly obligacionAbono = signal<Obligacion | null>(null);

  abrirAbono(obligacion: Obligacion, plantilla: TemplateRef<unknown>): void {
    if (this.modalAbono) return;

    this.errorAbono.set('');
    this.montoAbono.set(null);
    this.solicitudAbono = crypto.randomUUID();
    this.obligacionAbono.set(obligacion);
    const modal = this.modales.open(plantilla, {
      centered: true,
      ariaLabelledBy: 'titulo-abono-obligacion',
      beforeDismiss: () => !this.abonando()
    });
    this.modalAbono = modal;
    const limpiar = () => {
      this.modalAbono = undefined;
      this.obligacionAbono.set(null);
    };
    void modal.result.then(limpiar, limpiar);
  }
  readonly montoAbono = signal<number | null>(null);
  readonly abonando = signal(false);

  puedeAbonar(id: string, saldo: number | null): boolean {
    if (saldo === null || saldo <= 0) return false;
    return environment.useEmulators ? id.startsWith('DEMO-') : /^[1-9][0-9]*$/.test(id);
  }

  mostrarMontoAbono(monto: number | null): string {
    return monto === null ? '' : '$ ' + String(monto).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  editarMontoAbono(input: HTMLInputElement): void {
    const texto = input.value.replace(/^\$\s*/, '').replace(/\./g, '').trim();
    if (/^[0-9]*$/.test(texto)) {
      const monto = texto === '' ? null : Number(texto);
      if (monto === null || Number.isSafeInteger(monto)) {
        this.montoAbono.set(monto);
        this.errorAbono.set('');
      }
    }
    input.value = this.mostrarMontoAbono(this.montoAbono());
  }

  usarSaldoAbono(saldo: number | null): void {
    this.montoAbono.set(saldo);
    this.errorAbono.set('');
  }
  readonly errorAbono = signal('');

  async registrarAbonoDemo(id: string, monto: number, idMedioPago: string): Promise<void> {
    if (this.abonando()) return;
    const obligacion = this.obligacionAbono();
    if (!obligacion || obligacion.id !== id || obligacion.saldo === null) return;
    this.errorAbono.set('');
    if (monto > obligacion.saldo) {
      this.errorAbono.set('El abono no puede superar el saldo pendiente.');
      return;
    }
    if (!Number.isSafeInteger(monto) || monto <= 0) {
      this.errorAbono.set('Ingresa un abono válido en pesos.');
      return;
    }

    this.abonando.set(true);
    try {
      await firstValueFrom(this.http.post(
        environment.apiBaseUrl + (environment.useEmulators
          ? '/compras/obligaciones-demo/'
          : '/ingresos-gastos/obligaciones/') + encodeURIComponent(id) + '/abonar',
        { monto, idMedioPago, solicitudId: this.solicitudAbono }
      ));
      this.modalAbono?.close();
      if (environment.useEmulators) await this.consultar();
    } catch (error: unknown) {
      const respuesta = error as { error?: { message?: string } };
      this.errorAbono.set(respuesta.error?.message ?? 'No se pudo confirmar el abono DEMO.');
    } finally {
      this.abonando.set(false);
    }
  }

  moneda(valor: number | null): string {
    return valor === null ? 'Sin dato' : this.formato.format(valor);
  }
}
