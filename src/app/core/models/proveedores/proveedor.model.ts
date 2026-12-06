import type {
  FechaFirestore
} from '../common/fecha.model';

export interface Proveedor<TFecha = FechaFirestore> {
  alegraId: string;
  nombre: string;
  estado: string;
  tipos: string[];
  activo: boolean;

  creadoEn: TFecha;
  sincronizadoEn: TFecha;
}
