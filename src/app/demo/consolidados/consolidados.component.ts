
import { DetalleConsolidadoApiComponent }
  from '../modal/detalle-consolidado-api/detalle-consolidado-api.component';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { CrearConsolidadoApiComponent } from
  '../modal/crear-consolidado-api/crear-consolidado-api.component';

import type {
  ConsolidadoConCostoHttp,
  CrearConsolidadoRespuesta
} from
  'src/app/core/models/consolidados/consolidado-listado.model';

import {
  Component,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ConsolidadosApiService } from
  'src/app/services/consolidados/consolidados-api.service';

import type { ConsolidadoListadoResponse } from
  'src/app/core/models/consolidados/consolidado-listado.model';

@Component({
  selector: 'app-consolidados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './consolidados.component.html',
  styleUrls: ['./consolidados.component.scss']
})
export class ConsolidadosComponent implements OnInit {

  private readonly api = inject(ConsolidadosApiService);

  resultado: ConsolidadoListadoResponse | null = null;

  cargando = false;
  error = '';

  page = 1;
  limit = 10;
  search = '';
  estado = 'TODOS';

  readonly filtros = [
    { id: 'TODOS', nombre: 'Todos' },
    { id: 'PENDIENTE_SINCRONIZACION', nombre: 'Pendiente sincronización' },
    { id: 'EN_TRANSITO', nombre: 'En tránsito' },
    { id: 'ENTREGADO_DESTINO', nombre: 'Entregado destino' }
  ];


  private readonly modalService = inject(NgbModal);

  mensaje = '';
  avisoSincronizacion = '';
  sincronizandoId: string | null = null;


  sincronizandoActivos = false;

  sincronizarActivos(): void {

    if (
      this.sincronizandoActivos ||
      this.sincronizandoId ||
      this.cargando
    ) return;

    this.sincronizandoActivos = true;
    this.mensaje = '';
    this.avisoSincronizacion = '';

    this.api.sincronizarActivosGC().subscribe({

      next: respuesta => {

        this.sincronizandoActivos = false;

        const resultado = respuesta.data;

        if (
          resultado.fallidos > 0 ||
          resultado.pendientes > 0
        ) {

          this.avisoSincronizacion =
            `Sincronizados: ${resultado.sincronizados}. ` +
            `Fallidos: ${resultado.fallidos}. ` +
            `Pendientes: ${resultado.pendientes}.`;

        } else {

          this.mensaje =
            resultado.candidatos === 0
              ? 'No hay consolidados activos para sincronizar.'
              : `${resultado.sincronizados} consolidados actualizados. ` +
                `${resultado.transportesFinalizados} entregados destino.`;
        }

        this.cargar();
      },

      error: error => {

        this.sincronizandoActivos = false;

        this.avisoSincronizacion =
          error.error?.message ||
          'No fue posible sincronizar los consolidados activos.';

        this.cargar();
      }
    });
  }

  sincronizarConsolidado(carga: ConsolidadoConCostoHttp): void {

    if (this.sincronizandoActivos || this.sincronizandoId || this.cargando) return;

    this.sincronizandoId = carga.id;
    this.avisoSincronizacion = '';
    this.mensaje = '';

    this.api.sincronizarConsolidadoGC(carga.id).subscribe({

      next: respuesta => {

        this.sincronizandoId = null;

        if (respuesta.data.sincronizado) {

          this.mensaje =
            'Seguimiento actualizado correctamente.';

        } else {

          this.avisoSincronizacion =
            respuesta.data.mensaje;
        }

        this.cargar();
      },

      error: error => {

        this.sincronizandoId = null;

        this.avisoSincronizacion =
          error.error?.message ||
          'No fue posible sincronizar la guia.';

        this.cargar();
      }
    });
  }

  modalCreacionAbierto = false;

  costoEditando: string | null = null;
  nuevoCosto: number | null = null;
  guardandoCosto = false;


  abrirDetalleConsolidado(id: string): void {

    const modal = this.modalService.open(
      DetalleConsolidadoApiComponent,
      {
        size: 'xl',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        ariaLabelledBy: 'detalle-consolidado-title'
      }
    );

    const componente: DetalleConsolidadoApiComponent =
      modal.componentInstance;

    componente.consolidadoId = id;

    componente.onActualizado = () => {
      this.cargar();
    };
  }

  abrirCrearConsolidado(): void {

    if (this.modalCreacionAbierto) return;

    this.modalCreacionAbierto = true;

    const modal = this.modalService.open(
      CrearConsolidadoApiComponent,
      {
        size: 'xl',
        centered: true,
        scrollable: true,
        backdrop: 'static',
        keyboard: false,
        ariaLabelledBy: 'crear-consolidado-title'
      }
    );

    modal.result.then(

      (resultado: CrearConsolidadoRespuesta) => {

        this.modalCreacionAbierto = false;

        this.avisoSincronizacion = '';

        this.mensaje = resultado.sincronizacionInicial?.sincronizado
          ? 'Consolidado creado y seguimiento sincronizado.'
          : 'Consolidado creado correctamente.';

        if (!resultado.sincronizacionInicial?.sincronizado) {

          this.avisoSincronizacion =
            resultado.sincronizacionInicial?.mensaje ||
            'Pendiente sincronizar la guia.';
        }
        this.page = 1;
        this.search = '';
        this.estado = 'TODOS';
        this.cargar();
      },

      motivo => {
        this.modalCreacionAbierto = false;

        if (motivo === 'ACTUALIZAR') {
          this.cargar();
        }
      }
    );
  }

  editarCosto(carga: ConsolidadoConCostoHttp): void {

    this.costoEditando = carga.id;
    this.nuevoCosto = carga.valorEnvio ?? null;
  }

  guardarCosto(id: string): void {

    if (this.guardandoCosto ||
        (
          this.nuevoCosto !== null &&
          (!Number.isSafeInteger(this.nuevoCosto) ||
           this.nuevoCosto < 0)
        )) return;

    this.guardandoCosto = true;

    this.api.actualizarValorEnvioGC(
      id,
      this.nuevoCosto
    ).subscribe({

      next: respuesta => {
        this.guardandoCosto = false;
        this.costoEditando = null;
        this.mensaje = respuesta.data.mensaje;
        this.cargar();
      },

      error: error => {
        this.guardandoCosto = false;
        this.error = error.error?.message ||
          'No fue posible guardar el costo.';
      }
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {

    if (this.cargando) return;

    this.cargando = true;
    this.error = '';

    this.api.listarConsolidados(
      this.page,
      this.limit,
      this.search.trim(),
      this.estado
    ).subscribe({

      next: resultado => {
        this.resultado = resultado;
        this.cargando = false;
      },

      error: error => {
        this.cargando = false;
        this.resultado = null;

        this.error = error.error?.message ||
          'No fue posible cargar los consolidados.';
      }
    });
  }

  buscar(): void {
    this.page = 1;
    this.cargar();
  }

  cambiarEstado(estado: string): void {
    if (this.cargando) return;
    this.estado = estado;
    this.buscar();
  }

  limpiar(): void {
    this.search = '';
    this.estado = 'TODOS';
    this.buscar();
  }

  cambiarPagina(page: number): void {
    if (page < 1 || this.cargando) return;
    this.page = page;
    this.cargar();
  }

  etiquetaEstado(estado: string): string {
    return this.filtros.find(
      filtro => filtro.id === estado
    )?.nombre ?? estado;
  }
}
