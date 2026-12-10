import {
  Component,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { ConsolidadosApiService } from
  'src/app/services/consolidados/consolidados-api.service';

import type {
  CandidatosConsolidadoResponse
} from 'src/app/core/models/consolidados/consolidado-listado.model';

type Candidato = CandidatosConsolidadoResponse['data'][number];

@Component({
  selector: 'app-crear-consolidado-api',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './crear-consolidado-api.component.html'
})
export class CrearConsolidadoApiComponent implements OnInit {

  readonly modal = inject(NgbActiveModal);

  private readonly api = inject(ConsolidadosApiService);

  guia = '';
  valorEnvio: number | null = null;

  search = '';
  estado = 'ENTREGADO_USA';
  page = 1;

  resultado: CandidatosConsolidadoResponse | null = null;

  seleccion = new Map<string, Candidato>();

  cargando = false;
  guardando = false;
  confirmado = false;
  requiereVerificacion = false;
  error = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {

    if (this.cargando || this.guardando) return;

    this.cargando = true;
    this.error = '';

    this.api.consultarCandidatosGC(
      this.page,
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
          'No fue posible consultar las compras.';
      }
    });
  }

  buscar(): void {
    this.page = 1;
    this.cargar();
  }

  cambiarPagina(page: number): void {

    if (page < 1 ||
        this.cargando ||
        this.guardando) return;

    this.page = page;
    this.cargar();
  }

  seleccionar(compra: Candidato): void {

    if (this.guardando ||
        this.requiereVerificacion) return;

    if (this.seleccion.has(compra.alegraId)) {

      this.seleccion.delete(compra.alegraId);

    } else if (this.seleccion.size < 100) {

      this.seleccion.set(
        compra.alegraId,
        compra
      );
    }

    this.confirmado = false;
  }

  get seleccionadas(): Candidato[] {
    return Array.from(this.seleccion.values());
  }

  get puedeCrear(): boolean {

    return (
      /^[A-Z0-9-]{1,100}$/.test(
        this.guia.trim().toUpperCase()
      ) &&
      this.seleccion.size > 0 &&
      this.seleccion.size <= 100 &&
      (
        this.valorEnvio === null ||
        (
          Number.isSafeInteger(this.valorEnvio) &&
          this.valorEnvio >= 0
        )
      ) &&
      this.confirmado &&
      !this.cargando &&
      !this.guardando &&
      !this.requiereVerificacion
    );
  }

  cerrar(): void {

    if (!this.guardando) {
      this.modal.dismiss(
        this.requiereVerificacion
          ? 'ACTUALIZAR'
          : undefined
      );
    }
  }

  crear(): void {

    if (!this.puedeCrear) return;

    this.guardando = true;
    this.error = '';

    this.api.crearConsolidadoGC({
      guia: this.guia.trim().toUpperCase(),
      valorEnvio: this.valorEnvio,
      compraIds: Array.from(this.seleccion.keys())
    }).subscribe({

      next: resultado => {
        this.guardando = false;
        this.modal.close(resultado.data);
      },

      error: error => {

        this.guardando = false;

        this.requiereVerificacion =
          error.status === 0 ||
          error.status >= 500;

        this.error = this.requiereVerificacion
          ? 'Verifica si se creo el consolidado antes de reintentar.'
          : error.error?.message ||
            'No fue posible crear el consolidado.';
      }
    });
  }
}
