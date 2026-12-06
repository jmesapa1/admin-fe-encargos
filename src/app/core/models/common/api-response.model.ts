// Respuestas generales del backend administrativo LEDS.

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  code?: string;
  message?: string;
  mensaje?: string;
  detalles?: unknown;
}

// Operaciones que pueden devolver resultados parciales.
export interface ApiOperationResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiListResponse<T>
  extends ApiSuccessResponse<T[]> {
  total: number;
}

export type ApiResponse<T> =
  | ApiSuccessResponse<T>
  | ApiErrorResponse;
