import type {
  PedidoHttp,
  CompraHttp
} from 'src/app/core/models/http/http.model';

import type {
  ResumenFinancieroDetalle
} from '../models/pedido-detalle.model';

export function obtenerResumenFinanciero(
  entidad: PedidoHttp | CompraHttp
): ResumenFinancieroDetalle {

  const factura = entidad.factura;

  const resumen = entidad.resumenPagos;

  const totalConciliado =
    resumen.totalConciliado ??
    resumen.totalRegistrado;

  return {

    total: factura.total,

    totalPagado: factura.totalPagado,

    saldo: factura.saldo,

    totalPagosRegistrados:
      resumen.totalRegistrado,

    cantidadPagos:
      resumen.cantidad,

    historialCompleto:
      resumen.historialCompleto,

    diferenciaHistorial:
      Math.round(factura.totalPagado * 100) / 100 -
      Math.round(totalConciliado * 100) / 100

  };

}
