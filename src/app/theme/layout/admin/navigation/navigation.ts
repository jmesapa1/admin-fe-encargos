
export interface NavigationItem {
  id: string;
  title: string;
  type: 'item' | 'collapse' | 'group';
  translate?: string;
  icon?: string;
  hidden?: boolean;
  url?: string;
  classes?: string;
  exactMatch?: boolean;
  external?: boolean;
  target?: boolean;
  breadcrumbs?: boolean;
  badge?: {
    title?: string;
    type?: string;
  };
  children?: NavigationItem[];
}

export const NavigationItems: NavigationItem[] = [
  {
    id: 'navigation',
    title: 'Gestión administrativa',
    type: 'group',
    icon: 'icon-group',
    children: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        type: 'item',
        url: '/home',
        icon: 'feather icon-pie-chart'
      },
      {
        id: 'pedidos',
        title: 'Pedidos y compras',
        type: 'item',
        url: '/pedidos',
        icon: 'feather icon-clipboard'
      },
      {
        id: 'historico-pedidos',
        title: 'Histórico 2026',
        type: 'item',
        url: '/historico-pedidos',
        icon: 'feather icon-archive'
      },
      {
        id: 'calendario',
        title: 'Calendario',
        type: 'item',
        url: '/calendario',
        icon: 'feather icon-calendar'
      },
      {
        id: 'compras',
        title: 'Compras',
        type: 'item',
        url: '/compras',
        icon: 'feather icon-box'
      },
      {
        id: 'obligaciones-mensuales',
        title: 'Obligaciones',
        icon: 'feather icon-credit-card',
        type: 'item',
        url: '/obligaciones-mensuales'
      },
      {
        id: 'ingresos-gastos',
        title: 'Ingresos y gastos',
        type: 'item',
        url: '/ingresos-gastos',
        icon: 'feather icon-credit-card'
      },
      {
        id: 'llegada-pedidos',
        title: 'Llegada de pedidos',
        type: 'item',
        url: '/llegada-pedidos',
        icon: 'feather icon-package'
      },
      {
        id: 'consolidados',
        title: 'Consolidados',
        type: 'item',
        url: '/consolidados',
        icon: 'feather icon-package'
      },
      {
        id: 'novedades',
        title: 'Novedades',
        type: 'item',
        url: '/novedades',
        icon: 'feather icon-alert-triangle'
      },
    ]
  }
];
