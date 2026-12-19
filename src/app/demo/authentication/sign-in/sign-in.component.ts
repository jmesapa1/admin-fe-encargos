import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AuthService } from 'src/app/core/auth/auth.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [
    CommonModule,
    SharedModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss']
})
export default class SignInComponent {

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  email = '';
  password = '';
  cargando = false;
  mensajeError = '';

  async iniciarSesion(): Promise<void> {

    if (this.cargando) {
      return;
    }

    this.mensajeError = '';

    if (!this.email.trim() || !this.password) {
      this.mensajeError =
        'Ingresa tu correo y contraseña.';
      return;
    }

    this.cargando = true;

    try {

      const credencial = await this.authService.iniciarSesion(
        this.email,
        this.password
      );

      const { claims } = await credencial.user.getIdTokenResult();
      if (claims['bodega'] === true && claims['admin'] !== true) {
        await this.router.navigate(['/llegada-pedidos']);
        return;
      }

      await firstValueFrom(
        this.http.get(
          `${environment.apiBaseUrl}/me`
        )
      );

      this.password = '';

      if (claims['bienvenidaMarco'] === true) {
        const navegacionCompletada = await this.router.navigate(['/home']);
        if (navegacionCompletada) {
          void Swal.fire({
            title: 'Bienvenido, papá',
            imageUrl: 'assets/images/user/marco-mesa.webp',
            imageAlt: 'Foto familiar de Marco Mesa',
            imageWidth: 145,
            imageHeight: 145,
            html: '<p class="bienvenida-cargo">Marco Mesa · Gerente general</p>' +
              '<p>Cada reto que hemos superado nos ha enseñado a seguir creciendo. Me alegra que hoy sigamos construyendo Los Encargos de Salomón juntos.</p>' +
              '<p>Revisa cada dato con calma y dime qué te llama la atención o qué mejorarías. Siempre voy a tener en cuenta lo que me digas, porque tú eres parte de esto y tu experiencia nos ayuda a tomar mejores decisiones.</p>' +
              '<p><strong>Gracias por caminar conmigo.<br>Julián</strong></p>',
            confirmButtonText: 'Entrar al dashboard',
            confirmButtonColor: '#6f4a20',
            customClass: { popup: 'bienvenida-marco' },
          });
        }
      } else {
        await this.router.navigate(['/pedidos']);
      }

    } catch (error: unknown) {

      try {
        await this.authService.cerrarSesion();
      } catch {
        // Conservamos el error original.
      }

      if (error instanceof HttpErrorResponse) {

        if (error.status === 401 || error.status === 403) {
          this.mensajeError =
            'Tu cuenta no tiene permiso de Bodega ni de administrador.';
        } else {
          this.mensajeError =
            'No fue posible validar el acceso con el servidor.';
        }

      } else {

        this.mensajeError =
          'No fue posible iniciar sesión. Verifica tus credenciales.';

      }

    } finally {

      this.password = '';
      this.cargando = false;

    }
  }
}
