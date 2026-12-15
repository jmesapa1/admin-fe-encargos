import { inject as injectDatosGenerales } from '@angular/core';
import { HttpClient as HttpDatosGenerales, HttpErrorResponse as ErrorDatosGenerales } from '@angular/common/http';
import { firstValueFrom as respuestaDatosGenerales } from 'rxjs';
import { environment as entornoDatosGenerales } from 'src/environments/environment';
import { NotificacionesService as AvisosDatosGenerales } from 'src/app/core/notificaciones/notificaciones.service';
// Angular Import
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/auth/auth.service';
import { animate, style, transition, trigger } from '@angular/animations';

// bootstrap
import { NgbDropdownConfig } from '@ng-bootstrap/ng-bootstrap';
import { ComprasService } from 'src/app/services/compras/compras.service';
import { PagoService } from 'src/app/services/pago/pago.service';
import { PedidosService } from 'src/app/services/pedidos/pedidos.service';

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

  // public props
  visibleUserList: boolean;
  chatMessage: boolean;
  friendId!: number;

  // constructor
  constructor(public pedidoService: PedidosService, public pagoService: PagoService, public comprasService:ComprasService) {
    this.visibleUserList = false;
    this.chatMessage = false;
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
