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
