import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import ApexMaps from 'apexmaps';
import type { GeoInput } from 'apexmaps';
import { Subject, catchError, combineLatest, map, of, startWith, switchMap, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { pesos } from './dashboard-data';

interface TotalesTerritoriales { pedidos: number; ventas: number }
interface Departamento extends TotalesTerritoriales { codigo: string; nombre: string }
interface VentasTerritoriales {
  mes: string;
  departamentos: Departamento[];
  sinDepartamento: TotalesTerritoriales;
}

@Component({
  selector: 'app-ventas-departamento',
  standalone: true,
  templateUrl: './ventas-departamento.component.html',
  styleUrl: './ventas-departamento.component.scss'
})
export class VentasDepartamentoComponent {
  readonly mes = input.required<string>();
  readonly actualizar = new Subject<void>();
  readonly moneda = pesos;
  readonly errorMapa = signal(false);
  private readonly elementoMapa = viewChild<ElementRef<HTMLDivElement>>('mapa');
  private readonly http = inject(HttpClient);
  readonly consulta = toSignal(combineLatest([
    toObservable(this.mes), this.actualizar.pipe(startWith(undefined))
  ]).pipe(
    switchMap(([mes]) => this.http.get<{ success: boolean; data: VentasTerritoriales }>(
      environment.apiBaseUrl + '/dashboard/mensual',
      { params: { mes, vista: 'territorio' } }
    ).pipe(
      timeout(15000),
      map(respuesta => {
        if (!respuesta.success || respuesta.data?.mes !== mes || !Array.isArray(respuesta.data.departamentos)) {
          throw new Error('La API no devolvió ventas por departamento.');
        }
        return {
          datos: respuesta.data,
          ranking: respuesta.data.departamentos.filter(fila => fila.pedidos)
            .sort((a, b) => b.ventas - a.ventas || b.pedidos - a.pedidos),
          error: false
        };
      }),
      catchError(() => of({ datos: null, ranking: [], error: true })),
      startWith({ datos: null, ranking: [], error: false })
    ))
  ), { initialValue: { datos: null, ranking: [], error: false } });

  constructor() {
    effect(onCleanup => {
      const elemento = this.elementoMapa()?.nativeElement;
      const { datos } = this.consulta();
      if (!elemento || !datos) return;

      const serie = datos.departamentos.filter(fila => fila.pedidos > 0)
        .map(fila => ({ codigo: fila.codigo, value: fila.ventas }));
      const maximo = Math.max(1, ...serie.map(fila => fila.value));
      const geometria = this.http.get<GeoInput>('assets/colombia-departamentos.geojson').pipe(timeout(15000));
      let mapa: ApexMaps | undefined;
      let activo = true;
      this.errorMapa.set(false);

      const carga = geometria.subscribe({
        next: geo => {
          mapa = new ApexMaps(elemento, {
            chart: { height: 440 },
            geo: { map: geo, projection: 'mercator' },
            series: [{
              name: 'Ventas facturadas',
              joinBy: 'codigo',
              data: serie,
              scale: {
                type: 'linear',
                domain: [0, maximo],
                nice: false,
                palette: ['#f1db9a', '#b58531', '#66451b'],
                nullColor: '#edf0ec',
                nullLabel: 'Sin ventas'
              }
            }],
            legend: { show: false },
            tooltip: { valueFormatter: valor => this.moneda(valor) }
          });
          void mapa.render().catch(() => { if (activo) this.errorMapa.set(true); });
        },
        error: () => this.errorMapa.set(true)
      });

      onCleanup(() => {
        activo = false;
        carga.unsubscribe();
        mapa?.destroy();
      });
    }, { allowSignalWrites: true });
  }
}
