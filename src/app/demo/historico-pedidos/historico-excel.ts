import { Workbook } from 'exceljs';

export interface FilaHistorica {
  id: string;
  fechaPedido: string | null;
  fechaCompra: string | null;
  medioPago: string | null;
  costoProducto: number | null;
  valorVenta: number | null;
  anticipo: number | null;
  fechaAnticipo: string | null;
}

const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function generarExcelHistorico(filas: FilaHistorica[]) {
  const libro = new Workbook();
  const hoja = libro.addWorksheet('Histórico 2026', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });

  hoja.columns = [
    { header: 'ID pedido', width: 14 },
    { header: 'Fecha pedido', width: 16 },
    { header: 'Fecha compra', width: 16 },
    { header: 'Medio de pago', width: 22 },
    { header: 'Costo producto', width: 18 },
    { header: 'Valor venta', width: 18 },
    { header: 'Anticipo cliente', width: 20 },
    { header: 'Fecha anticipo', width: 18 },
  ];

  for (const columna of [2, 3, 8]) hoja.getColumn(columna).numFmt = 'dd/mm/yyyy';
  for (const columna of [5, 6, 7]) hoja.getColumn(columna).numFmt = '"$"#,##0.##';

  const encabezado = hoja.getRow(1);
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF564B23' } };
  hoja.autoFilter = 'A1:H1';

  const fechaExcel = (fecha: string | null) => fecha ? new Date(`${fecha}T00:00:00Z`) : null;
  for (const fila of filas) {
    hoja.addRow([
      fila.id, fechaExcel(fila.fechaPedido), fechaExcel(fila.fechaCompra), fila.medioPago,
      fila.costoProducto, fila.valorVenta, fila.anticipo, fechaExcel(fila.fechaAnticipo),
    ]);
  }
  return libro.xlsx.writeBuffer();
}

export async function descargarExcelHistorico(filas: FilaHistorica[], periodo: string): Promise<void> {
  const contenido = await generarExcelHistorico(filas);
  const url = URL.createObjectURL(new Blob([new Uint8Array(contenido)], { type: TIPO_XLSX }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `historico-pedidos-2026-${periodo}.xlsx`;
  document.body.appendChild(enlace);
  try {
    enlace.click();
  } finally {
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
