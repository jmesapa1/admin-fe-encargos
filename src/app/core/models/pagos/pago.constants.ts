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


/**
 * Representacion visual de los metodos comerciales.
 * No modifica la clasificacion financiera.
 */
export interface LogoMetodoPago {
  src: string;
  alt: string;
  ancho: number;
}

export const LOGOS_METODOS_PAGO:
  Partial<Record<MetodoPago, LogoMetodoPago>> = {
    TRANSFERENCIA: {
      src: 'assets/images/Logo-transferencia.png',
      alt: 'Transferencia bancaria',
      ancho: 90
    },
    EFECTIVO: {
      src: 'assets/images/efectivo.png',
      alt: 'Efectivo',
      ancho: 50
    },
    ADDI: {
      src: 'assets/images/addi-logo.png',
      alt: 'Addi',
      ancho: 70
    },
    SISTECREDITO: {
      src: 'assets/images/sistecredito-logo.png',
      alt: 'Sistecredito',
      ancho: 90
    },
    TARJETA_CREDITO: {
      src: 'assets/images/tarjeta-credito.jpg',
      alt: 'Tarjeta de crédito',
      ancho: 70
    }
  };

export function obtenerLogoMetodoPago(
  metodo: string | null | undefined
): LogoMetodoPago | null {
  if (!esMetodoPagoCliente(metodo)) {
    return null;
  }

  return LOGOS_METODOS_PAGO[metodo] ?? null;
}
