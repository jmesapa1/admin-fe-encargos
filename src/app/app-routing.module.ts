
import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminComponent } from './theme/layout/admin/admin.component';
import { GuestComponent } from './theme/layout/guest/guest.component';
import { authGuard } from './core/auth/auth.guard';

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'pedidos',
        pathMatch: 'full'
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./demo/pedidos/pedidos.component')
      },
      {
        path: 'consolidados',
        loadComponent: () =>
          import('./demo/consolidados/consolidados.component')
            .then(m => m.ConsolidadosComponent),
        data: {
          titulo: 'Gestión de consolidados'
        }
      },
      {
        path: 'home',
        loadComponent: () =>
          import('./components/proximamente/proximamente.component')
            .then(m => m.ProximamenteComponent),
        data: {
          titulo: 'Dashboard'
        }
      },
      {
        path: 'control-gastos',
        loadComponent: () =>
          import('./components/proximamente/proximamente.component')
            .then(m => m.ProximamenteComponent),
        data: {
          titulo: 'Control de gastos'
        }
      }
    ]
  },
  {
    path: '',
    component: GuestComponent,
    children: [
      {
        path: 'auth/signin',
        loadComponent: () =>
          import('./demo/authentication/sign-in/sign-in.component')
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'pedidos'
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
