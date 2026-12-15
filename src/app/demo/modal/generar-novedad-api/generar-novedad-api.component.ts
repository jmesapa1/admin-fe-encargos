import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import type {
  PedidoFila
} from '../../pedidos/models/pedido-fila.model';

import {
  NovedadesApiService,
  CatalogoNovedad,
  TipoNovedad,
  AlternativaNovedad
} from 'src/app/services/novedades/novedades-api.service';

@Component({
  selector: 'app-generar-novedad-api',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './generar-novedad-api.component.html'
})
export class GenerarNovedadApiComponent implements OnInit {

  @Input() fila!: PedidoFila;

  readonly activeModal = inject(NgbActiveModal);

  private readonly api = inject(NovedadesApiService);

  catalogo: CatalogoNovedad[] = [];

  tipo: TipoNovedad | '' = '';

  mensajePublico = '';

  observacionesInternas = '';

  confirmado = false;

  cargando = true;

  guardando = false;

  error: string | null = null;

  ngOnInit(): void {

    this.cargarCatalogo();

  }

  cargarCatalogo(): void {

    this.cargando = true;
    this.error = null;

    this.api.obtenerCatalogo().subscribe({

      next: catalogo => {

        this.catalogo = catalogo;
        this.cargando = false;

      },

      error: () => {

        this.cargando = false;

        this.error =
          'No fue posible consultar el catalogo de novedades.';

      }

    });

  }

  get seleccion(): CatalogoNovedad | undefined {

    return this.catalogo.find(
      opcion => opcion.tipo === this.tipo
    );

  }

  seleccionarTipo(tipo: TipoNovedad | ''): void {

    this.tipo = tipo;

    this.mensajePublico =
      this.seleccion?.mensajePublico ?? '';

    this.confirmado = false;

  }

  etiquetaAlternativa(
    alternativa: AlternativaNovedad
  ): string {

    const etiquetas = {

      CONTINUAR_ESPERANDO: 'Continuar esperando',

      CAMBIAR_PRODUCTO: 'Cambiar de producto',

      CAMBIAR_TALLA: 'Cambiar de talla'

    };

    return etiquetas[alternativa];

  }

  get puedeGuardar(): boolean {

    return Boolean(
      this.fila &&
      this.tipo &&
      this.confirmado &&
      this.mensajePublico.trim() &&
      this.mensajePublico.length <= 3000 &&
      this.observacionesInternas.length <= 5000 &&
      !this.cargando &&
      !this.guardando
    );

  }

  guardar(): void {

    if (!this.puedeGuardar || !this.tipo) return;

    this.guardando = true;
    this.error = null;

    this.api.crear({

      pedidoId: this.fila.pedido.alegraId,

      tipo: this.tipo,

      mensajePublico: this.mensajePublico.trim(),

      observacionesInternas:
        this.observacionesInternas.trim()

    }).subscribe({

      next: novedad => {

        this.guardando = false;
        this.activeModal.close(novedad);

      },

      error: error => {

        this.guardando = false;

        this.error =
          error?.error?.message ??
          'No fue posible registrar la novedad.';

      }

    });

  }

}
