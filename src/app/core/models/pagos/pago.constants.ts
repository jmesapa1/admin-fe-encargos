export type TipoPago =
  | 'in'
  | 'out';

export type ClasificacionPago =
  | 'VENTA'
  | 'COMPRA';

export type OrigenClasificacionPago =
  | 'AUTOMATICA'
  | 'MANUAL';

export const METODOS_PAGO_CLIENTE = {
  EFECTIVO: {
    nombre: 'Efectivo',
  },
  TRANSFERENCIA: {
    nombre: 'Transferencia bancaria',
  },
  TARJETA_CREDITO: {
    nombre: 'Tarjeta de crédito',
  },
  ADDI: {
    nombre: 'Addi',
  },
  SISTECREDITO: {
    nombre: 'Sistecrédito',
  },
} as const;

export type MetodoPagoCliente =
  keyof typeof METODOS_PAGO_CLIENTE;

export type MetodoPago =
  | MetodoPagoCliente
  | 'SIN_CLASIFICAR';

export function esMetodoPagoCliente(
  valor: unknown
): valor is MetodoPagoCliente {
  return (
    typeof valor === 'string' &&
    Object.prototype.hasOwnProperty.call(
      METODOS_PAGO_CLIENTE,
      valor
    )
  );
}
