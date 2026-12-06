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
