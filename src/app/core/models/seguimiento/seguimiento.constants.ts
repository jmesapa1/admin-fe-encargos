export const ESTADOS_SEGUIMIENTO = {
  PENDIENTE: {
    nombre: 'Pendiente',
    nombreCliente: 'Pedido confirmado',
    progreso: 0,
    orden: 0,
    excepcional: false,
  },
  EN_CAMINO_USA: {
    nombre: 'En camino USA',
    nombreCliente: 'En camino a USA',
    progreso: 20,
    orden: 1,
    excepcional: false,
  },
  ENTREGADO_USA: {
    nombre: 'Entregado a USA',
    nombreCliente: 'Recibido en USA',
    progreso: 40,
    orden: 2,
    excepcional: false,
  },
  EN_CAMINO_MED: {
    nombre: 'En camino a MED',
    nombreCliente: 'En camino a Colombia',
    progreso: 60,
    orden: 3,
    excepcional: false,
  },
  ESPERA_DESPACHO: {
    nombre: 'Espera de despacho',
    nombreCliente: 'Disponible en bodega',
    progreso: 80,
    orden: 4,
    excepcional: false,
  },
  ENTREGADO_CLIENTE: {
    nombre: 'Entregado cliente',
    nombreCliente: 'Pedido entregado',
    progreso: 100,
    orden: 5,
    excepcional: false,
  },
  NOVEDAD: {
    nombre: 'Novedad',
    nombreCliente: 'Pedido con novedad',
    progreso: null,
    orden: null,
    excepcional: true,
  },
  CANCELADO: {
    nombre: 'Cancelado',
    nombreCliente: 'Pedido cancelado',
    progreso: null,
    orden: null,
    excepcional: true,
  },
} as const;

export type EstadoSeguimiento =
  keyof typeof ESTADOS_SEGUIMIENTO;

export function esEstadoValido(
  estado: unknown
): estado is EstadoSeguimiento {
  return (
    typeof estado === 'string' &&
    Object.prototype.hasOwnProperty.call(
      ESTADOS_SEGUIMIENTO,
      estado
    )
  );
}
