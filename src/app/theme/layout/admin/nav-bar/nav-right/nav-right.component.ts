import { inject as injectDatosGenerales } from '@angular/core';
import { HttpClient as HttpDatosGenerales, HttpErrorResponse as ErrorDatosGenerales } from '@angular/common/http';
import { firstValueFrom as respuestaDatosGenerales } from 'rxjs';
import { environment as entornoDatosGenerales } from 'src/environments/environment';
import { NotificacionesService as AvisosDatosGenerales } from 'src/app/core/notificaciones/notificaciones.service';
// Angular Import
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, exhaustMap, merge, Subject, timer } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/auth/auth.service';
import { animate, style, transition, trigger } from '@angular/animations';

// bootstrap
import { NgbDropdownConfig } from '@ng-bootstrap/ng-bootstrap';
import { ComprasService } from 'src/app/services/compras/compras.service';
import { PagoService } from 'src/app/services/pago/pago.service';
import { PedidosService } from 'src/app/services/pedidos/pedidos.service';

interface ActividadTracking {
  id: string;
  tipo: 'intento' | 'consulta';
  nombreCliente?: string | null;
  fecha: number;
}

@Component({
  selector: 'app-nav-right',
  templateUrl: './nav-right.component.html',
  styleUrls: ['./nav-right.component.scss'],
  providers: [NgbDropdownConfig],
  animations: [
    trigger('slideInOutLeft', [
      transition(':enter', [style({ transform: 'translateX(100%)' }), animate('300ms ease-in', style({ transform: 'translateX(0%)' }))]),
      transition(':leave', [animate('300ms ease-in', style({ transform: 'translateX(100%)' }))])
    ]),
    trigger('slideInOutRight', [
      transition(':enter', [style({ transform: 'translateX(-100%)' }), animate('300ms ease-in', style({ transform: 'translateX(0%)' }))]),
      transition(':leave', [animate('300ms ease-in', style({ transform: 'translateX(-100%)' }))])
    ])
  ]
})
export class NavRightComponent {
  private readonly httpDatosGenerales = injectDatosGenerales(HttpDatosGenerales);
  private readonly avisosDatosGenerales = injectDatosGenerales(AvisosDatosGenerales);
  actualizandoDatosGenerales = false;

  async actualizarDatosGenerales(evento: MouseEvent): Promise<void> {
    evento.stopPropagation();
    if (this.actualizandoDatosGenerales) return;
    if (entornoDatosGenerales.useEmulators && !entornoDatosGenerales.production) {
      this.avisosDatosGenerales.mostrar({
        tipo: 'advertencia',
        titulo: 'Actualización general',
        mensaje: 'Abre una sesión conectada a producción para sincronizar con Alegra.'
      });
      return;
    }
    if (!window.confirm('¿Actualizar pedidos, compras, pagos y proveedores desde Alegra?')) return;

    this.actualizandoDatosGenerales = true;
    try {
      const respuesta = await respuestaDatosGenerales(this.httpDatosGenerales.post<{
        success: boolean;
        data?: { estado?: string; mensaje?: string };
        message?: string;
      }>(entornoDatosGenerales.apiBaseUrl + '/sincronizacion/ejecutar',
        { alcance: 'todos', forzar: true }));
      const completada = respuesta.success && respuesta.data?.estado === 'COMPLETADA';
      this.avisosDatosGenerales.mostrar({
        tipo: completada ? 'exito' : 'advertencia',
        titulo: completada ? 'Datos sincronizados' : 'Actualización general',
        mensaje: respuesta.data?.mensaje || respuesta.message || 'Revisa el resultado de la sincronización.'
      });
    } catch (error) {
      const mensaje = error instanceof ErrorDatosGenerales
        ? error.error?.data?.mensaje ?? error.error?.message : null;
      this.avisosDatosGenerales.mostrar({
        tipo: 'advertencia',
        titulo: 'Actualización sin confirmar',
        mensaje: typeof mensaje === 'string' ? mensaje : 'No se pudo confirmar la sincronización general.'
      });
    } finally {
      this.actualizandoDatosGenerales = false;
    }
  }


  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  cerrandoSesion = false;
  errorSesion = '';

  get nombreUsuario(): string {
    return this.authService.usuarioActual?.displayName
      || 'Administrador LEDS';
  }

  get correoUsuario(): string {
    return this.authService.usuarioActual?.email || '';
  }

  async cerrarSesion(): Promise<void> {

    if (this.cerrandoSesion) {
      return;
    }

    this.cerrandoSesion = true;
    this.errorSesion = '';

    try {

      await this.authService.cerrarSesion();

      await this.router.navigate(
        ['/auth/signin'],
        { replaceUrl: true }
      );

    } catch {

      this.errorSesion =
        'No fue posible cerrar la sesion. Intenta nuevamente.';

    } finally {

      this.cerrandoSesion = false;

    }
  }

  actividad: ActividadTracking[] = [];
  pendientes = 0;
  errorActividad = false;
  actividadCargada = false;
  private readonly actualizarActividad = new Subject<void>();
  private readonly destroyRef = inject(DestroyRef);

  mensajeActividad(evento: ActividadTracking): string {
    const cliente = evento.nombreCliente?.trim() || 'Un cliente';
    return evento.tipo === 'intento'
      ? `${cliente} intentó consultar sus pedidos.`
      : `${cliente} consultó sus pedidos.`;
  }

  alternarActividad(): void {
    this.visibleUserList = !this.visibleUserList;
    if (this.visibleUserList) {
      this.pendientes = 0;
      this.actualizarActividad.next();
    }
  }

  // public props
  visibleUserList: boolean;
  chatMessage: boolean;
  friendId!: number;

  // constructor
  constructor(public pedidoService: PedidosService, public pagoService: PagoService, public comprasService:ComprasService) {
    this.visibleUserList = false;
    this.chatMessage = false;
    merge(timer(0, 20000), this.actualizarActividad).pipe(
      exhaustMap(() => this.httpDatosGenerales.get<{ data: ActividadTracking[] }>(
        entornoDatosGenerales.apiBaseUrl + '/tracking/actividad'
      ).pipe(catchError(() => {
        this.errorActividad = true;
        return EMPTY;
      }))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ data }) => {
      if (this.actividadCargada) {
        const anteriores = new Set(this.actividad.map(evento => evento.id));
        const nuevos = data.filter(evento => !anteriores.has(evento.id));
        if (!this.visibleUserList) this.pendientes += nuevos.length;
        if (nuevos.length) {
          this.avisosDatosGenerales.mostrar({
            tipo: 'exito',
            titulo: 'Actividad de Mis pedidos',
            mensaje: nuevos.length === 1
              ? this.mensajeActividad(nuevos[0])
              : `${nuevos.length} nuevas actividades en Mis pedidos.`
          });
        }
      }
      this.actividad = data;
      this.actividadCargada = true;
      this.errorActividad = false;
    });
  }

  // public method
  onChatToggle(friendID: number) {
    this.friendId = friendID;
    this.chatMessage = !this.chatMessage;
  }

  refrescarInfo(){
    this.pedidoService.obtenerPedidos()
    this.comprasService.obtenerCompras()
    this.pagoService.obtenerPagos()

  }
}
