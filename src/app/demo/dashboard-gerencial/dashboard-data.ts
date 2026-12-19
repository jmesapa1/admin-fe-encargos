export const lineas = ['Tenis', 'Relojes', 'Bolsos', 'Otros'];
export const etapas = ['Comprado', 'En camino a USA', 'Recibido en USA', 'En camino a Medellín', 'En bodega', 'Entregado'];
export const canales = ['Contado directo', 'Addi', 'Sistecrédito'];
export const fecha = (anio: number, mes: number, dia: number) => new Date(Date.UTC(anio, mes, dia));
export const sumarDias = (f: Date, dias: number) => new Date(+f + dias * 86400000);
export const claveFecha = (f: Date) => f.toISOString().slice(0, 10);
export const pesos = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);
export const sumar = <T>(datos: T[], importe: (fila: T) => number) => datos.reduce((total, fila) => total + importe(fila), 0);

export interface PedidoPiloto {
  id: string;
  cliente: string;
  nuevo: boolean;
  linea: string;
  canal: string;
  estado: string;
  municipio: string;
  barrio: string;
  zona: string;
  proveedor: string;
  venta: number;
  costo: number | null;
  abono: number;
  pagadoProveedor: number;
  fecha: Date;
  llegada: Date | null;
  recepcion: Date | null;
  venceProveedor: Date | null;
}

const ubicaciones = [
  ['Medellín', 'Belén', 'Suroccidente'], ['Envigado', '', 'Valle de Aburrá'],
  ['Medellín', 'El Poblado', 'Suroriente'], ['Bello', '', 'Valle de Aburrá'],
  ['Medellín', 'Laureles', 'Centroccidente'], ['Rionegro', '', 'Oriente']
];

export function pedidosPiloto(anio: number, mes: number): PedidoPiloto[] {
  return Array.from({ length: 72 }, (_, i) => {
    const cliente = i < 42 ? i : i % 21;
    const [municipio, barrio, zona] = ubicaciones[cliente % ubicaciones.length];
    const venta = 290000 + ((i * 11 + mes * 3 + anio) % 23) * 27000;
    const canal = canales[(i + Math.floor(i / 4)) % canales.length];
    const estado = etapas[(i + Math.floor(i / 7)) % etapas.length];
    const dia = 1 + Math.floor(i / 3);
    const fechaPedido = fecha(anio, mes, dia);
    const recepcion = estado === 'En bodega' || estado === 'Entregado' ? sumarDias(fechaPedido, 2) : null;
    const costo = i % 17 === 0 ? null : Math.round(venta * (.53 + (i % 6) * .04));
    return {
      id: String(7201 + i), cliente: 'Cliente ' + String(cliente + 1).padStart(2, '0'),
      nuevo: cliente === i && i % 3 === 0, linea: lineas[i % lineas.length], canal, estado,
      municipio, barrio, zona, proveedor: 'Proveedor ' + String.fromCharCode(65 + i % 3),
      venta, costo, abono: canal === 'Contado directo' ? (i % 7 === 0 ? venta : Math.round(venta * .4)) : 0,
      pagadoProveedor: costo === null ? 0 : i % 4 === 0 ? Math.round(costo * .55) : costo,
      fecha: fechaPedido, llegada: recepcion ?? (i % 10 ? sumarDias(fechaPedido, 12 + i % 9) : null),
      recepcion, venceProveedor: i % 13 ? sumarDias(fechaPedido, 21) : null
    };
  });
}

export const saldo = (p: PedidoPiloto) => p.venta - p.abono;
export const saldoProveedor = (p: PedidoPiloto) => (p.costo ?? 0) - p.pagadoProveedor;

export function ventanaCobro(p: PedidoPiloto): [Date, Date] | null {
  if (p.canal !== 'Contado directo') {
    const anio = p.fecha.getUTCFullYear();
    const mes = p.fecha.getUTCMonth();
    if (p.canal === 'Sistecrédito') {
      const liquidacion = fecha(anio, mes + 3, 15);
      return [liquidacion, liquidacion];
    }
    const destino = mes + 1;
    const ultimoDia = fecha(anio, destino + 1, 0).getUTCDate();
    const estimada = fecha(anio, destino, Math.min(p.fecha.getUTCDate(), ultimoDia));
    return [estimada, estimada];
  }
  if (p.recepcion) {
    const despacho = sumarDias(p.recepcion, 1);
    return [despacho, despacho];
  }
  return p.llegada ? [sumarDias(p.llegada, 3), sumarDias(p.llegada, 4)] : null;
}

export interface Movimiento {
  fecha: Date | null;
  importe: number;
  concepto: string;
  real: boolean;
}

export function movimientos(pedidos: PedidoPiloto[], corte: Date, operativos: number, personales: number): Movimiento[] {
  const datos: Movimiento[] = [];
  for (const p of pedidos) {
    if (p.abono) datos.push({ fecha: p.fecha, importe: p.abono, concepto: 'Abono directo', real: true });
    if (p.pagadoProveedor) datos.push({ fecha: p.fecha, importe: -p.pagadoProveedor, concepto: 'Compra pagada', real: true });
    if (saldo(p)) datos.push({ fecha: ventanaCobro(p)?.[1] ?? null, importe: saldo(p), concepto: p.canal, real: false });
    if (saldoProveedor(p)) datos.push({ fecha: p.venceProveedor, importe: -saldoProveedor(p), concepto: p.proveedor, real: false });
  }
  if (operativos) datos.push({ fecha: corte, importe: -operativos, concepto: 'Gastos operativos', real: true });
  if (personales) datos.push({ fecha: corte, importe: -personales, concepto: 'Gastos personales', real: true });
  return datos;
}
