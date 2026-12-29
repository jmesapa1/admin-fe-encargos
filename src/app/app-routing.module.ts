import { bodegaGuard } from './core/auth/bodega.guard';

import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminComponent } from './theme/layout/admin/admin.component';
import { GuestComponent } from './theme/layout/guest/guest.component';
import { authGuard } from './core/auth/auth.guard';

const routes: Routes = [
  {
    path: 'llegada-pedidos',
    canActivate: [bodegaGuard],
    loadComponent: () =>
      import('./demo/llegada-pedidos/llegada-pedidos.component')
        .then(m => m.LlegadaPedidosComponent)
  },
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
        path: 'compras',
        loadComponent: () => import('./demo/compras/compras.component').then(m => m.ComprasComponent),
        data: { titulo: 'Compras' }
      },
      {
        path: 'obligaciones-mensuales',
        loadComponent: () => import('./demo/obligaciones-mensuales/obligaciones-mensuales.component')
          .then(m => m.ObligacionesMensualesComponent)
      },
      {
        path: 'ingresos-gastos',
        loadComponent: () => import('./demo/ingresos-gastos/ingresos-gastos.component')
          .then(m => m.IngresosGastosComponent)
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./demo/pedidos/pedidos.component')
      },
      {
        path: 'historico-pedidos',
        loadComponent: () =>
          import('./demo/historico-pedidos/historico-pedidos.component').then(m => m.HistoricoPedidosComponent),
        data: { titulo: 'Histórico 2026' }
      },
      {
        path: 'calendario',
        loadComponent: () =>
          import('./demo/calendario/calendario.component').then(m => m.CalendarioComponent),
        data: { titulo: 'Calendario' }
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
        path: 'novedades',
        loadComponent: () =>
          import('./demo/novedades/novedades.component')
            .then(m => m.NovedadesComponent),
        data: {
          titulo: 'Gestión de novedades'
        }
      },
      {
        path: 'home',
        loadComponent: () =>
          import('./demo/dashboard-gerencial/dashboard-gerencial.component')
            .then(m => m.DashboardGerencialComponent),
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
