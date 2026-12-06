import type { FechaCalendario } from './fecha.model';

/**
 * Información financiera y comercial común
 * de las facturas provenientes de Alegra.
 */
export interface FacturaBase {
  numero: string;

  fecha: FechaCalendario | null;
  vencimiento: FechaCalendario | null;

  total: number;
  totalPagado: number;
  saldo: number;
  estado: string;

  productoId: string | null;
  productoNombre: string;

  cantidad: number;
  precio: number;
}

/**
 * Factura de venta asociada a un pedido.
 */
export interface PedidoFactura extends FacturaBase {
  clienteId: string | null;
  clienteNombre: string;
}

/**
 * Factura de compra asociada a un proveedor.
 */
export interface CompraFactura extends FacturaBase {
  proveedorId: string | null;
  proveedorNombre: string;
}
