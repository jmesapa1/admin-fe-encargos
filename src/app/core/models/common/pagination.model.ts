// Contratos comunes de paginación administrativa.

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPaginas: number;
  tieneAnterior: boolean;
  tieneSiguiente: boolean;
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  paginacion: Pagination;
}

export interface PaginatedSummaryResponse<T, R, F>
  extends PaginatedResponse<T> {
  resumen: R;
  filtros: F;
}
