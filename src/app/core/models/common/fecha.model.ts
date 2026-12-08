import type { Timestamp } from 'firebase/firestore';

/**
 * Fecha de calendario utilizada por Alegra.
 * Formato esperado: YYYY-MM-DD.
 */
export type FechaCalendario = string;

/**
 * Fecha recibida directamente desde Firestore.
 */
export type FechaFirestore = Timestamp;

/**
 * Timestamp de Firestore serializado por HTTP.
 */
export interface FechaHttp {
  _seconds: number;
  _nanoseconds: number;
}

/**
 * Convierte una fecha HTTP a Date.
 */
export function fechaHttpADate(
  fecha: FechaHttp | null | undefined
): Date | null {

  if (!fecha) {
    return null;
  }

  return new Date(
    fecha._seconds * 1000 +
    fecha._nanoseconds / 1000000
  );
}
