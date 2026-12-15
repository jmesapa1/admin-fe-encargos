import {
  Component,
  Input,
  OnInit,
  DestroyRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

import {
  AsociacionesApiService
} from 'src/app/services/asociaciones/asociaciones-api.service';

import {
  ProductosApiService
} from 'src/app/services/productos/productos-api.service';

import type {
  AsociacionCandidatos,
  CompraCandidata
} from 'src/app/core/models/asociaciones/asociacion.model';

import type {
  ProductoImagen
} from 'src/app/core/models/productos/producto.model';

interface EstadoFotografias {
  imagenes: ProductoImagen[];
  indice: number;
  cargando: boolean;
  consultado: boolean;
  error: string | null;
  errorArchivo: boolean;
}

function crearEstadoFotografias(): EstadoFotografias {
  return {
    imagenes: [],
    indice: 0,
    cargando: false,
    consultado: false,
    error: null,
    errorArchivo: false
  };
}

@Component({
  selector: 'app-asociar-compra-api',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './asociar-compra-api.component.html',
  styleUrls: ['./asociar-compra-api.component.scss']
})
export class AsociarCompraApiComponent implements OnInit {

  @Input({ required: true })
  pedidoId!: string;

  readonly modal = inject(NgbActiveModal);

  private readonly asociacionesApi =
    inject(AsociacionesApiService);

  private readonly productosApi =
    inject(ProductosApiService);

  private readonly destroyRef =
    inject(DestroyRef);

  private consultaVenta: Subscription | null = null;
  private consultaCompra: Subscription | null = null;

  resultado: AsociacionCandidatos | null = null;

  seleccionada: CompraCandidata | null = null;

  venta = crearEstadoFotografias();
  compra = crearEstadoFotografias();

  cargando = false;
  asociando = false;
  errorAsociacion: string | null = null;
  error: string | null = null;

  ngOnInit(): void {
    this.cargarCandidatos();
  }

  cargarCandidatos(): void {

    if (this.cargando) return;

    this.consultaVenta?.unsubscribe();
    this.consultaCompra?.unsubscribe();

    this.resultado = null;
    this.seleccionada = null;

    this.venta = crearEstadoFotografias();
    this.compra = crearEstadoFotografias();

    this.cargando = true;
    this.error = null;

    this.asociacionesApi
      .obtenerCandidatos(this.pedidoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: resultado => {
          this.resultado = resultado;
          this.cargando = false;
          this.cargarVenta();
        },

        error: error => {
          this.cargando = false;

          this.error = error instanceof HttpErrorResponse
            && typeof error.error?.message === 'string'
              ? error.error.message
              : 'No fue posible consultar las compras compatibles.';
        }

      });
  }

  cargarVenta(): void {

    this.consultaVenta?.unsubscribe();

    this.venta = crearEstadoFotografias();

    this.consultaVenta = this.consultarFotografias(
      this.resultado?.productoId ?? null,
      this.venta
    );
  }

  seleccionarCompra(candidato: CompraCandidata): void {

    if (
      this.asociando ||
      !this.resultado?.candidatos.includes(candidato) ||
      this.seleccionada === candidato
    ) {
      return;
    }

    this.errorAsociacion = null;
    this.seleccionada = candidato;

    this.cargarCompra();
  }

  cargarCompra(): void {

    this.consultaCompra?.unsubscribe();

    this.compra = crearEstadoFotografias();

    if (!this.seleccionada) return;

    this.consultaCompra = this.consultarFotografias(
      this.seleccionada.compra.factura.productoId,
      this.compra
    );
  }

  private consultarFotografias(
    productoId: string | null,
    estado: EstadoFotografias
  ): Subscription | null {

    const id = productoId?.trim();

    if (!id || !/^[1-9][0-9]*$/.test(id)) {

      estado.error =
        'El producto no tiene un identificador valido de Alegra.';

      estado.consultado = true;

      return null;
    }

    estado.cargando = true;

    return this.productosApi
      .obtenerProducto(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: producto => {

          estado.imagenes = producto.imagenes.filter(
            imagen =>
              typeof imagen.url === 'string' &&
              imagen.url.startsWith('https://')
          );

          estado.indice = 0;
          estado.cargando = false;
          estado.consultado = true;
        },

        error: () => {

          estado.cargando = false;
          estado.consultado = true;

          estado.error =
            'No fue posible consultar las fotografias en Alegra.';
        }

      });
  }

  imagenActual(
    estado: EstadoFotografias
  ): ProductoImagen | null {

    return estado.imagenes[estado.indice] ?? null;
  }

  cambiarImagen(
    estado: EstadoFotografias,
    incremento: number
  ): void {

    estado.indice = Math.max(
      0,
      Math.min(
        estado.imagenes.length - 1,
        estado.indice + incremento
      )
    );

    estado.errorArchivo = false;
  }

  imagenNoDisponible(
    estado: EstadoFotografias,
    imagen: ProductoImagen
  ): void {

    if (this.imagenActual(estado) === imagen) {
      estado.errorArchivo = true;
    }
  }

  get puedeComparar(): boolean {

    return !!this.seleccionada &&
      this.venta.imagenes.length > 0 &&
      this.compra.imagenes.length > 0 &&
      !this.venta.cargando &&
      !this.compra.cargando &&
      !this.venta.error &&
      !this.compra.error &&
      !this.venta.errorArchivo &&
      !this.compra.errorArchivo;
  }

  confirmarAsociacion(): void {
    const candidata = this.seleccionada;
    if (!candidata || !this.puedeComparar || this.asociando) return;

    this.asociando = true;
    this.errorAsociacion = null;

    this.asociacionesApi.asociar(this.pedidoId, candidata.compra.alegraId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.modal.close('asociada'),
        error: (error: unknown) => {
          this.asociando = false;
          const mensaje = error instanceof HttpErrorResponse
            ? error.error?.message
            : error instanceof Error ? error.message : null;
          this.errorAsociacion = typeof mensaje === 'string'
            ? mensaje
            : 'No fue posible guardar la asociación.';
        }
      });
  }

  cerrar(): void {
    if (!this.asociando) this.modal.dismiss('cerrar');
  }

}
