import { VentasDepartamentoComponent } from './ventas-departamento.component';
import { NgApexchartsModule } from 'ng-apexcharts';
import type { ApexAxisChartSeries, ApexChart, ApexStroke, ApexTooltip, ApexXAxis, ApexYAxis } from 'ng-apexcharts';
import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { canales, claveFecha, etapas, fecha, lineas, movimientos, pedidosPiloto, pesos, saldo, saldoProveedor, sumar, sumarDias, ventanaCobro } from './dashboard-data';
import type { PedidoPiloto } from './dashboard-data';

interface TotalesCajaRegistrada {
  entradas: number;
  salidas: number;
  neto: number;
  pagos: number;
}

interface CajaRegistrada {
  mes: string;
  moneda: 'COP';
  total: TotalesCajaRegistrada;
  dias: (TotalesCajaRegistrada & { fecha: string })[];
  sinFechaEnColeccion: number;
  omitidosDelMes: number;
}

interface DatosResumenGerencial {
  comprasMes: number;
  comprasSemanales?: { cantidad: number; total: number }[];
  totalObligaciones: number;
  obligacionesSinTotal: number;
  envios: number | null;
  enviosSinValor: number;
  ingresos: Partial<Record<string, number>>;
  obligaciones: {
    id: string; factura: string; proveedor: string;
    total: number | null; abonado: number | null; saldo: number | null;
    progreso: number | null;
  }[];
}

interface ResumenMensual {
  resumenGerencial?: DatosResumenGerencial;
  mes: string;
  pedidos: number;
  cancelados: number;
  excluidosSimulacion: number;
  porRevisar: number;
  ventas: number;
  costeados: number;
  sinCosto: number;
  detalleSinCosto?: {
    pedidoId: string;
    factura: string;
    venta: number;
    motivo: string;
  }[];
  ventasSinCosto: number;
  ventasCosteadas: number;
  costo: number;
  utilidadBruta: number;
  margenBruto: number | null;
  semanas: { semana: number; pedidos: number; ventas: number }[];
}

interface Tabla { titulo: string; columnas: string[]; filas: (string | number)[][] }
interface Indicador { titulo: string; valor: string | number; detalle?: string; info?: string }

@Component({
  standalone: true,
  imports: [VentasDepartamentoComponent, CommonModule, NgApexchartsModule],
  templateUrl: './dashboard-gerencial.component.html',
  styleUrls: ['./dashboard-gerencial.component.scss']
})
export class DashboardGerencialComponent {
  readonly dashboardSimulado = ('dashboardSimulado' in environment && environment.dashboardSimulado === true)
    || (environment.useEmulators && !environment.production);
  readonly vistas = ['Cierre mensual', 'Flujo de caja', 'Cartera y proveedores', 'Pedidos en tránsito', 'Rentabilidad'];
  readonly meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  readonly lineas = lineas;
  readonly etapas = etapas.slice(0, 5);
  readonly vista = signal(-1);
  readonly anio = signal(2026);
  readonly mes = signal(11);
  readonly linea = signal('');
  readonly cliente = signal('');
  readonly etapa = signal('');
  readonly municipio = signal('');
  readonly semanal = signal(false);
  readonly pedido = signal<PedidoPiloto | null>(null);
  readonly moneda = pesos;
  readonly corte = computed(() => fecha(this.anio(), this.mes() + 1, 0));
  readonly pedidos = computed(() => pedidosPiloto(this.anio(), this.mes()).filter(p =>
    (!this.linea() || p.linea === this.linea()) &&
    (!this.cliente() || p.nuevo === (this.cliente() === 'nuevo'))
  ));
  readonly venta = computed(() => sumar(this.pedidos(), p => p.venta));
  readonly gastos = computed(() => Math.round(this.venta() * .08));
  readonly personales = computed(() => Math.round(this.venta() * .025));
  readonly flujos = computed(() => movimientos(this.pedidos(), this.corte(), this.gastos(), this.personales()));
  private readonly http = inject(HttpClient);
  private readonly cajaRecibida = signal<CajaRegistrada | null>(null);
  readonly mesCaja = computed(() => this.anio() + '-' + String(this.mes() + 1).padStart(2, '0'));
  readonly cajaRegistrada = computed(() => {
    const caja = this.cajaRecibida();
    return caja?.mes === this.mesCaja() ? caja : null;
  });
  readonly cargandoCaja = signal(false);
  readonly errorCaja = signal<{ mes: string; mensaje: string } | null>(null);

  async consultarCajaRegistrada(): Promise<void> {
    if (this.cargandoCaja()) return;
    const mes = this.mesCaja();
    this.cargandoCaja.set(true);
    this.errorCaja.set(null);
    this.cajaRecibida.set(null);

    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: CajaRegistrada;
      }>(environment.apiBaseUrl + '/dashboard/caja', { params: { mes } }).pipe(timeout(15000)));

      if (respuesta.success !== true || respuesta.data?.mes !== mes ||
          respuesta.data.moneda !== 'COP' || !Array.isArray(respuesta.data.dias) ||
          !respuesta.data.total) {
        throw new Error('Respuesta de caja inválida.');
      }

      if (this.mesCaja() === mes) this.cajaRecibida.set(respuesta.data);
    } catch {
      this.errorCaja.set({
        mes,
        mensaje: 'No se pudo consultar el mes. Verifica tu sesión y que Functions Emulator esté activo.'
      });
    } finally {
      this.cargandoCaja.set(false);
    }
  }

  private readonly mensualRecibido = signal<ResumenMensual | null>(null);
  readonly resumenMensual = computed(() => {
    const datos = this.mensualRecibido();
    return datos?.mes === this.mesCaja() ? datos : null;
  });
  readonly cargandoMensual = signal(false);
  readonly errorMensual = signal('');

  readonly graficaVentas: ApexChart = {
    type: 'area', height: 230, toolbar: { show: false }, zoom: { enabled: false }
  };
  readonly graficaPagos: ApexChart = {
    type: 'bar', height: 230, toolbar: { show: false }
  };
  readonly trazoVentas: ApexStroke = { curve: 'straight', width: 3 };
  private readonly numeroEje = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  readonly formatoEjeCop = (valor: number | string): string => {
    const importe = Number(valor);
    if (!Number.isFinite(importe)) return String(valor);
    const magnitud = Math.abs(importe);
    const prefijo = importe < 0 ? '-$ ' : '$ ';
    if (magnitud >= 1_000_000) return prefijo + this.numeroEje.format(magnitud / 1_000_000) + ' M';
    if (magnitud >= 1_000) return prefijo + this.numeroEje.format(magnitud / 1_000) + ' mil';
    return prefijo + this.numeroEje.format(magnitud);
  };
  readonly ejeVentasResumen: ApexYAxis = { labels: { formatter: this.formatoEjeCop } };
  readonly tooltipResumen: ApexTooltip = { y: { formatter: valor => this.moneda(valor) } };
  readonly ventasResumen = computed(() => {
    const semanas = this.resumenMensual()?.semanas ?? [];
    const [anio, mes] = this.mesCaja().split('-').map(Number);
    const ultimoDia = fecha(anio, mes, 0).getUTCDate();
    const mesCorto = this.meses[mes - 1].slice(0, 3).toLowerCase();
    const categories = semanas.map(({ semana }) => {
      const inicio = (semana - 1) * 7 + 1;
      const fin = Math.min(semana * 7, ultimoDia);
      const dias = inicio === fin ? String(inicio) : inicio + '–' + fin;
      return 'S' + semana + ' · ' + dias + ' ' + mesCorto;
    });

    return {
      series: [{ name: 'Ventas', data: semanas.map(s => s.ventas) }],
      xaxis: { categories }
    };
  });
  readonly pagosResumen = computed(() => {
    const ingresos = this.resumenMensual()?.resumenGerencial?.ingresos;
    const categorias = this.canalesResumen.map(canal => ({
      titulo: canal.titulo, valor: ingresos?.[canal.clave] ?? 0
    }));
    if (ingresos?.['otros']) categorias.push({ titulo: 'Otros', valor: ingresos['otros'] });
    return {
      series: [{ name: 'Pagos recibidos', data: categorias.map(canal => canal.valor) }],
      xaxis: { categories: categorias.map(canal => canal.titulo), labels: { formatter: this.formatoEjeCop } }
    };
  });

  readonly canalesResumen = [
    { clave: 'addi', titulo: 'Addi' },
    { clave: 'sistecredito', titulo: 'Sistecrédito' },
    { clave: 'wompi', titulo: 'Wompi' },
    { clave: 'transferencia', titulo: 'Transferencia' },
    { clave: 'efectivo', titulo: 'Efectivo' }
  ];
  private solicitudMensual = 0;

  constructor() {
    effect(() => {
      if (this.vista() !== -1) return;
      const mes = this.mesCaja();
      untracked(() => {
        if (this.resumenMensual()?.mes !== mes) void this.consultarMensual();
      });
    }, { allowSignalWrites: true });
  }

  importeResumen(valor: number | null): string {
    return this.moneda(valor ?? 0);
  }

  async consultarMensual(): Promise<void> {
    const solicitud = ++this.solicitudMensual;
    const mes = this.mesCaja();
    this.cargandoMensual.set(true);
    this.errorMensual.set('');
    this.mensualRecibido.set(null);
    try {
      const respuesta = await firstValueFrom(this.http.get<{
        success: boolean;
        data: ResumenMensual;
      }>(environment.apiBaseUrl + '/dashboard/mensual', {
        params: { mes }
      }).pipe(timeout(15000)));

      if (!respuesta.success || respuesta.data?.mes !== mes ||
          !Array.isArray(respuesta.data.semanas)) {
        throw new Error('Respuesta mensual inválida.');
      }
      if (solicitud === this.solicitudMensual && this.mesCaja() === mes) this.mensualRecibido.set(respuesta.data);
    } catch {
      if (solicitud === this.solicitudMensual && this.mesCaja() === mes) this.errorMensual.set('No se pudo consultar el cierre mensual.');
    } finally {
      if (solicitud === this.solicitudMensual) this.cargandoMensual.set(false);
    }
  }

  readonly saldoInicial = 4200000;
  readonly diasCaja = computed(() => {
    const corte = this.corte();
    const inicio = fecha(this.anio(), this.mes(), 1);
    const porDia = new Map<string, { entradas: number; salidas: number }>();
    for (const m of this.flujos()) {
      if (!m.fecha || (!m.real && m.fecha <= corte)) continue;
      const clave = claveFecha(m.fecha);
      const d = porDia.get(clave) ?? { entradas: 0, salidas: 0 };
      d.entradas += Math.max(0, m.importe);
      d.salidas += Math.max(0, -m.importe);
      porDia.set(clave, d);
    }
    let acumulado = this.saldoInicial;
    return Array.from({ length: corte.getUTCDate() + 90 }, (_, i) => {
      const f = sumarDias(inicio, i);
      const d = porDia.get(claveFecha(f)) ?? { entradas: 0, salidas: 0 };
      acumulado += d.entradas - d.salidas;
      return { fecha: f, real: f <= corte, ...d, saldo: acumulado };
    });
  });
  readonly transito = computed(() => this.pedidos().filter(p => !p.recepcion));
  readonly rastreo = computed(() => this.pedidos().filter(p => p.estado !== 'Entregado' && (!this.etapa() || p.estado === this.etapa())));
  readonly municipios = computed(() => [...new Set(this.pedidos().map(p => p.municipio))].sort());

  cambiarVista(indice: number): void {
    if (!this.dashboardSimulado && indice > 1) return;
    this.vista.set(indice);
    this.pedido.set(null);
  }

  mostrarFecha(f: Date | null): string {
    return f ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeZone: 'UTC' }).format(f) : 'Sin fecha prevista';
  }

  mostrarVentana(p: PedidoPiloto): string {
    const ventana = ventanaCobro(p);
    if (!ventana) return 'Sin fecha prevista';
    const [inicio, fin] = ventana;
    return +inicio === +fin ? this.mostrarFecha(inicio) : this.mostrarFecha(inicio) + ' – ' + this.mostrarFecha(fin);
  }

  margen(utilidad: number, venta: number): string {
    return venta ? new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 1 }).format(utilidad / venta) : '—';
  }

  private agrupar(datos: PedidoPiloto[], clave: (p: PedidoPiloto) => string): [string, PedidoPiloto[]][] {
    const grupos = new Map<string, PedidoPiloto[]>();
    for (const pedido of datos) {
      const nombre = clave(pedido);
      const grupo = grupos.get(nombre) ?? [];
      grupo.push(pedido);
      grupos.set(nombre, grupo);
    }
    return [...grupos.entries()].sort((a, b) => sumar(b[1], p => p.venta) - sumar(a[1], p => p.venta));
  }

  readonly indicadores = computed<Indicador[]>(() => {
    const p = this.pedidos();
    const venta = this.venta();
    const costeo = p.filter(o => o.costo !== null);
    const v = sumar(costeo, o => o.venta);
    const costo = sumar(costeo, o => o.costo ?? 0);
    const transito = this.transito();
    const disponibles = this.diasCaja();
    const minimo = disponibles.filter(d => !d.real).reduce((a, b) => b.saldo < a.saldo ? b : a);
    const sinFecha = this.flujos().filter(m => !m.real && (!m.fecha || m.fecha <= this.corte()));
    const tarjeta = (titulo: string, valor: number, detalle?: string, info?: string) => ({ titulo, valor: pesos(valor), detalle, info });
    switch (this.vista()) {
      case 0: return [tarjeta('Ventas netas', venta, p.length + ' pedidos'), tarjeta('Recaudo efectivo', sumar(p, o => o.abono)), tarjeta('Utilidad bruta costeada', v - costo, this.margen(v - costo, v)), tarjeta('Gastos del mes', this.gastos() + this.personales())];
      case 1: return [
        tarjeta('Saldo inicial', this.saldoInicial, 'Caja y bancos ficticios',
          'Monto fijo de $4.200.000 con el que inicia la simulación. Es un supuesto del piloto.'),
        tarjeta('Disponible al corte', disponibles[this.corte().getUTCDate() - 1].saldo, undefined,
          'Saldo inicial más los abonos menos las compras pagadas y los gastos simulados hasta el último día del mes. Excluye los cobros y pagos que siguen pendientes al corte.'),
        tarjeta('Mínimo proyectado', minimo.saldo, this.mostrarFecha(minimo.fecha),
          'Menor saldo diario durante los 90 días posteriores al corte. Parte del disponible al corte y suma los cobros previstos y resta los pagos previstos. La fecha indica cuándo se alcanza ese mínimo.'),
        tarjeta('Cobros por reprogramar', sumar(sinFecha.filter(m => m.importe > 0), m => m.importe), 'Sin fecha o con fecha vencida',
          'Suma de los ingresos pendientes del piloto que no tienen fecha o cuya fecha estimada es igual o anterior al corte. Se excluyen de la proyección hasta asignarles una fecha futura.')
      ];
      case 2: return [...canales.map(c => tarjeta(c === canales[0] ? 'Cartera directa' : 'Por liquidar · ' + c,
        sumar(p.filter(o => o.canal === c), saldo),
        c === 'Addi' ? 'Desembolso estimado en 1 mes' : c === 'Sistecrédito' ? 'Liquidación mensual el día 15' : undefined,
        c === canales[0]
          ? 'Suma del valor de los pedidos de contado directo menos los abonos recibidos, para los pedidos filtrados del piloto.'
          : c === 'Sistecrédito'
            ? 'Suma de los saldos pendientes de Sistecrédito. Los pagos de un mismo mes se proyectan juntos el día 15 del tercer mes siguiente. Ejemplo: enero se liquida el 15 de abril.'
            : 'Suma de los saldos pendientes de Addi. Cada desembolso se estima un mes calendario después de la fecha del pedido.')),
        tarjeta('Cuentas por pagar', sumar(p, saldoProveedor), undefined,
          'Suma del costo de compra menos lo ya pagado a cada proveedor, para los pedidos filtrados del piloto.')];
      case 3: return [{ titulo: 'Pendientes de llegar', valor: transito.length }, tarjeta('Costo confirmado en tránsito', sumar(transito, o => o.costo ?? 0)), tarjeta('Pagado a proveedores', sumar(transito, o => o.pagadoProveedor)), tarjeta('Saldo directo por cobrar', sumar(transito.filter(o => o.canal === canales[0]), saldo))];
      case 4: return [
        tarjeta('Ventas costeadas', v, undefined,
          'Suma del valor de venta de los pedidos que tienen un costo registrado en el piloto, según los filtros seleccionados.'),
        tarjeta('Costo de ventas confirmado', costo, undefined,
          'Suma del costo de compra registrado para los mismos pedidos incluidos en Ventas costeadas.'),
        tarjeta('Utilidad bruta', v - costo, this.margen(v - costo, v),
          'Ventas costeadas menos el costo de esas ventas. El margen es la utilidad bruta dividida entre las ventas costeadas, expresada como porcentaje.'),
        tarjeta('Ventas pendientes de costear', venta - v, undefined,
          'Valor de venta de los pedidos que todavía no tienen costo registrado. Se calcula restando las ventas costeadas del total de ventas filtradas.')
      ];
      default: return [{titulo:'Clientes del período', valor:new Set(p.map(o=>o.cliente)).size}, {titulo:'Primeras compras', valor:p.filter(o=>o.nuevo).length}, {titulo:'Municipios',valor:this.municipios().length}, tarjeta('Ventas del período',venta)];
    }
  });

  readonly tablas = computed<Tabla[]>(() => {
    const p = this.pedidos();
    const tabla = (titulo: string, columnas: string[], filas: Tabla['filas']): Tabla => ({titulo,columnas,filas});
    switch (this.vista()) {
      case 0: {
        const semanas = Array.from({length:5}, (_, i) => p.filter(o=>Math.floor((o.fecha.getUTCDate()-1)/7)===i));
        const valor = (g: PedidoPiloto[]) => sumar(g,o=>o.venta);
        const costeados = p.filter(o=>o.costo!==null);
        const utilidad = valor(costeados)-sumar(costeados,o=>o.costo??0);
        return [
          tabla('Ventas por modalidad',['Modalidad','Pedidos','Ventas','Recaudo'],canales.map(c=>{
            const g=p.filter(o=>o.canal===c); return [c,g.length,pesos(valor(g)),pesos(sumar(g,o=>o.abono))];
          })),
          tabla('Resultado del período',['Concepto','Valor'],[
            ['Utilidad bruta costeada',pesos(utilidad)],['Gastos operativos',pesos(this.gastos())],['Gastos personales',pesos(this.personales())],['Resultado provisional después de gastos personales',pesos(utilidad-this.gastos()-this.personales())]
          ]),
          tabla('Ventas por semana',['Semana del mes','Pedidos','Ventas','Variación'],semanas.map((g,i)=>[
            i+1,g.length,pesos(valor(g)),i && valor(semanas[i-1]) ? this.margen(valor(g)-valor(semanas[i-1]),valor(semanas[i-1])) : '—'
          ]))
        ];
      }
      case 1: {
        const dias=this.diasCaja();
        const grupos=this.semanal() ? Array.from({length:Math.ceil(dias.length/7)},(_,i)=>dias.slice(i*7,i*7+7)) : dias.map(d=>[d]);
        const pendientes=this.flujos().filter(m=>!m.real&&(!m.fecha||m.fecha<=this.corte()));
        return [
          tabla('Caja por período',['Fecha','Tipo','Entradas','Salidas','Disponible'],grupos.map(g=>[
            this.mostrarFecha(g[0].fecha)+(g.length>1?' – '+this.mostrarFecha(g[g.length-1].fecha):''),
            g.every(d=>d.real)?'Real simulado':g.some(d=>d.real)?'Mixto':'Proyección',
            pesos(sumar(g,d=>d.entradas)),pesos(sumar(g,d=>d.salidas)),pesos(g[g.length-1].saldo)
          ])),
          tabla('Movimientos por programar',['Concepto','Tipo','Monto'],pendientes.map(m=>[m.concepto,m.importe<0?'Pago':'Cobro',pesos(Math.abs(m.importe))]))
        ];
      }
      case 2: return [
        tabla('Por cobrar',['Pedido','Cliente','Estado','Origen','Saldo','Ventana de cobro'],p.filter(o=>saldo(o)>0).map(o=>['#'+o.id,o.cliente,o.estado,o.canal,pesos(saldo(o)),this.mostrarVentana(o)])),
        tabla('Por pagar a proveedores',['Proveedor','Pedido','Saldo','Fecha prevista'],p.filter(o=>saldoProveedor(o)>0).map(o=>[o.proveedor,'#'+o.id,pesos(saldoProveedor(o)),this.mostrarFecha(o.venceProveedor)]))
      ];
      case 4: return [
        ['Tipo de producto',(o:PedidoPiloto)=>o.linea],['Cliente',(o:PedidoPiloto)=>o.cliente],
        ['Ciudad o municipio',(o:PedidoPiloto)=>o.municipio],['Zona',(o:PedidoPiloto)=>o.zona],
        ['Barrio',(o:PedidoPiloto)=>o.barrio || 'Sin barrio']
      ].map(([etiqueta,clave])=>tabla('Por '+String(etiqueta).toLowerCase(),[String(etiqueta),'Ventas costeadas','Costo','Utilidad','Margen'],this.agrupar(p,clave as (o:PedidoPiloto)=>string).map(([n,g])=>{
        const c=g.filter(o=>o.costo!==null), v=sumar(c,o=>o.venta), costo=sumar(c,o=>o.costo??0);
        return [n,pesos(v),pesos(costo),pesos(v-costo),this.margen(v-costo,v)];
      })));
      case 5: {
        const z=p.filter(o=>!this.municipio()||o.municipio===this.municipio());
        const clientes=this.agrupar(z,o=>o.cliente);
        return [
          tabla('Antioquia por municipio',['Municipio','Pedidos','Ventas'],this.agrupar(z,o=>o.municipio).map(([n,g])=>[n,g.length,pesos(sumar(g,o=>o.venta))])),
          tabla('Barrios de Medellín',['Barrio','Pedidos','Ventas'],this.agrupar(z.filter(o=>o.municipio==='Medellín'),o=>o.barrio).map(([n,g])=>[n,g.length,pesos(sumar(g,o=>o.venta))])),
          tabla('Clientes por valor de compra',['Cliente','Pedidos','Ventas'],clientes.slice(0,10).map(([n,g])=>[n,g.length,pesos(sumar(g,o=>o.venta))])),
          tabla('Clientes frecuentes',['Cliente','Pedidos','Ventas'],[...clientes].filter(([,g])=>g.length>1).sort((a,b)=>b[1].length-a[1].length).slice(0,10).map(([n,g])=>[n,g.length,pesos(sumar(g,o=>o.venta))])),
          tabla('Primera compra del período',['Cliente','Pedido','Fecha','Compra'],z.filter(o=>o.nuevo).map(o=>[o.cliente,'#'+o.id,this.mostrarFecha(o.fecha),pesos(o.venta)]))
        ];
      }
      default: return [];
    }
  });

  readonly grafico = computed(() => {
    const caja = this.vista() === 1;
    const dias = caja ? this.diasCaja() : [];
    const ultimoReal = dias.findIndex(dia => !dia.real) - 1;
    const chart: ApexChart = { type: caja ? 'line' : 'bar', height: 300, toolbar: { show: false } };
    const xaxis: ApexXAxis = caja ? { type: 'datetime', labels: { datetimeUTC: true } } : { categories: canales };
    const yaxis: ApexYAxis = { labels: { formatter: this.formatoEjeCop } };
    const stroke: ApexStroke = { curve: 'straight', width: caja ? 3 : 0 };
    const tooltip: ApexTooltip = { y: { formatter: pesos } };
    const series: ApexAxisChartSeries = caja ? [
      { name: 'Real simulado', data: dias.map(d => ({ x: +d.fecha, y: d.real ? d.saldo : null })) },
      { name: 'Proyectado', data: dias.map((d, i) => ({ x: +d.fecha, y: !d.real || i === ultimoReal ? d.saldo : null })) }
    ] : [
      { name: 'Ventas', data: canales.map(canal => sumar(this.pedidos().filter(p => p.canal === canal), p => p.venta)) }
    ];
    return { chart, xaxis, yaxis, stroke, tooltip, series };
  });
}
