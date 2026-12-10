export interface CrearCompraRequest {
  proveedorId: string;
  valorCompra: number;
}

export interface CrearCompraResult {
  pedidoId: string;
  compraId: string;
  asociado: boolean;
  modificado: boolean;
  simulado: boolean;
  mensaje: string;
}

export interface CrearCompraHttpResponse {
  success: true;
  data: CrearCompraResult;
}
