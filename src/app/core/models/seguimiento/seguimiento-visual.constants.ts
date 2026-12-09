import type {
  EstadoSeguimiento
} from './seguimiento.constants';

export type EstadoVisual =
  | EstadoSeguimiento
  | 'TODOS'
  | 'SIN_ASOCIAR'
  | 'FALTA_COMPRAR';

export interface ConfiguracionEstadoVisual {
  nombre: string;
  color: string;
  texto: string;
}

export const ESTADOS_VISUALES: Readonly<
  Record<EstadoVisual, ConfiguracionEstadoVisual>
> = {
  TODOS: {
    nombre: 'Todos',
    color: '#635323',
    texto: '#FFFFFF'
  },
  SIN_ASOCIAR: {
    nombre: 'Sin asociar',
    color: '#94A3B8',
    texto: '#17212B'
  },
  FALTA_COMPRAR: {
    nombre: 'Falta comprar',
    color: '#E91E63',
    texto: '#17212B'
  },
  PENDIENTE: {
    nombre: 'Pendiente',
    color: '#94A3B8',
    texto: '#17212B'
  },
  EN_CAMINO_USA: {
    nombre: 'En camino USA',
    color: '#2563EB',
    texto: '#FFFFFF'
  },
  ENTREGADO_USA: {
    nombre: 'Entregado USA',
    color: '#6366B9',
    texto: '#FFFFFF'
  },
  EN_CAMINO_MED: {
    nombre: 'En camino a MED',
    color: '#A8C5A0',
    texto: '#17212B'
  },
  ESPERA_DESPACHO: {
    nombre: 'Espera de despacho',
    color: '#F5B344',
    texto: '#17212B'
  },
  ENTREGADO_CLIENTE: {
    nombre: 'Entregado cliente',
    color: '#0D9488',
    texto: '#17212B'
  },
  NOVEDAD: {
    nombre: 'Novedad',
    color: '#0891B2',
    texto: '#17212B'
  },
  CANCELADO: {
    nombre: 'Cancelado',
    color: '#DC3545',
    texto: '#FFFFFF'
  }
};

export function obtenerEstadoVisual(
  estado: string | null | undefined
): ConfiguracionEstadoVisual {
  if (
    estado &&
    Object.prototype.hasOwnProperty.call(
      ESTADOS_VISUALES,
      estado
    )
  ) {
    return ESTADOS_VISUALES[estado as EstadoVisual];
  }

  return {
    nombre: estado
      ? estado.replace(/_/g, ' ')
      : 'No disponible',
    color: '#64748B',
    texto: '#FFFFFF'
  };
}
