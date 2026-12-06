import type {
  FechaFirestore
} from '../common/fecha.model';

import type {
  PedidoFactura
} from '../common/factura.model';

import type {
  Seguimiento
} from '../seguimiento/seguimiento.model';

export type PedidoSeguimiento<TFecha = FechaFirestore> =
  Seguimiento<TFecha>;

export interface Pedido<TFecha = FechaFirestore> {
  alegraId: string;

  factura: PedidoFactura;

  compraId: string | null;

  seguimiento: PedidoSeguimiento<TFecha>;

  creadoEn: TFecha;
  sincronizadoEn: TFecha;
}
