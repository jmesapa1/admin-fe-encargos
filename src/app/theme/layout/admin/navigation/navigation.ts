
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
        id: 'pedidos',
        title: 'Pedidos y compras',
        type: 'item',
        url: '/pedidos',
        icon: 'feather icon-clipboard'
      },
      {
        id: 'consolidados',
        title: 'Consolidados',
        type: 'item',
        url: '/consolidados',
        icon: 'feather icon-package'
      },
      {
        id: 'dashboard',
        title: 'Dashboard',
        type: 'item',
        url: '/home',
        icon: 'feather icon-pie-chart'
      },
      {
        id: 'gastos',
        title: 'Control de gastos',
        type: 'item',
        url: '/control-gastos',
        icon: 'feather icon-dollar-sign'
      }
    ]
  }
];
