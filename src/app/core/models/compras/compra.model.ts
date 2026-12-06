import type {
  FechaFirestore
} from '../common/fecha.model';

import type {
  CompraFactura
} from '../common/factura.model';

import type {
  Seguimiento
} from '../seguimiento/seguimiento.model';

import type {
  EstadoAdquisicion,
  ModalidadCompra
} from './compra.constants';

export type CompraSeguimiento<TFecha = FechaFirestore> =
  Seguimiento<TFecha>;

export interface Compra<TFecha = FechaFirestore> {
  alegraId: string;

  factura: CompraFactura;

  modalidad: ModalidadCompra;

  estadoAdquisicion: EstadoAdquisicion;

  pedidoId: string | null;
  consolidadoId: string | null;

  seguimiento: CompraSeguimiento<TFecha>;

  creadoEn: TFecha;
  sincronizadoEn: TFecha;
}
