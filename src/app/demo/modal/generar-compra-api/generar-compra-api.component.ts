import {
  Component,
  Input,
  OnInit,
  DestroyRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, timeout } from 'rxjs';

import {
  PedidosApiService
} from 'src/app/services/pedidos/pedidos-api.service';

import {
  ProductosApiService
} from 'src/app/services/productos/productos-api.service';

import {
  ProveedoresApiService
} from 'src/app/services/proveedores/proveedores-api.service';

import type {
  PedidoHttp,
  ProveedorHttp
} from 'src/app/core/models/http/http.model';

@Component({
  selector: 'app-generar-compra-api',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './generar-compra-api.component.html'
})
export class GenerarCompraApiComponent implements OnInit {

  @Input({ required: true })
  pedido!: PedidoHttp;

  readonly modal = inject(NgbActiveModal);

  private readonly pedidosApi = inject(PedidosApiService);
  private readonly productosApi = inject(ProductosApiService);
  private readonly proveedoresApi = inject(ProveedoresApiService);
  private readonly destroyRef = inject(DestroyRef);

  proveedores: ProveedorHttp[] = [];

  cargando = false;
  generando = false;
  fotoDisponible = false;
  requiereRevision = false;

  error: string | null = null;

  readonly formulario = new FormGroup({

    proveedorId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),

    valorCompra: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(0)
      ]
    ),

    confirmado: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue]
    })

  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {

    if (this.cargando || this.generando) return;

    this.error = null;
    this.fotoDisponible = false;

    const productoId =
      this.pedido?.factura?.productoId;

    if (!productoId) {
      this.error = 'El pedido no tiene un producto valido.';
      return;
    }

    this.cargando = true;

    forkJoin({
      proveedores: this.proveedoresApi.obtenerActivos(),
      producto: this.productosApi.obtenerProducto(productoId)
    })
    .pipe(
      takeUntilDestroyed(this.destroyRef)
    )
    .subscribe({

      next: ({ proveedores, producto }) => {

        this.proveedores = proveedores;

        this.fotoDisponible =
          producto.imagenes.length > 0;

        this.cargando = false;

      },

      error: () => {

        this.cargando = false;

        this.error =
          'No fue posible consultar los proveedores o el producto.';

      }

    });
  }

  get cantidad(): number {
    return this.pedido?.factura?.cantidad ?? 0;
  }

  get totalCompra(): number {

    return (
      (this.formulario.controls.valorCompra.value ?? 0)
      * this.cantidad
    );
  }

  get puedeGenerar(): boolean {

    const valores = this.formulario.getRawValue();

    return (
      !this.cargando &&
      !this.generando &&
      !this.requiereRevision &&
      this.formulario.valid &&
      typeof valores.valorCompra === 'number' &&
      Number.isSafeInteger(valores.valorCompra) &&
      valores.valorCompra >= 0 &&
      Number.isSafeInteger(this.cantidad) &&
      this.cantidad > 0 &&
      Number.isSafeInteger(this.totalCompra) &&
      this.proveedores.some(
        proveedor =>
          proveedor.alegraId === valores.proveedorId
      )
    );
  }

  generar(): void {

    if (!this.puedeGenerar) return;

    const valores = this.formulario.getRawValue();

    this.generando = true;
    this.error = null;

    this.formulario.disable();

    this.pedidosApi
      .crearCompra(this.pedido.alegraId, {
        proveedorId: valores.proveedorId,
        valorCompra: valores.valorCompra!
      })
      .pipe(
        timeout(60000),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: resultado => {

          this.generando = false;
          this.modal.close(resultado);

        },

        error: error => {

          this.generando = false;

          const falloValidacion =
            error instanceof HttpErrorResponse &&
            [400, 422].includes(error.status);

          if (falloValidacion) {

            this.formulario.enable();

            this.formulario.controls.confirmado.setValue(false);

            this.error =
              typeof error.error?.message === 'string'
                ? error.error.message
                : 'La solicitud no es valida.';

            if (error.error?.code === 'PRODUCTO_VENTA_SIN_IMAGEN') {
              this.fotoDisponible = false;
            }

            return;
          }

          this.requiereRevision = true;

          this.error =
            'La operacion requiere verificacion. No generes otra factura hasta revisar su estado.';

        }

      });
  }

  cerrar(): void {

    if (this.generando) return;

    this.modal.dismiss(
      this.requiereRevision
        ? 'COMPRA_REQUIERE_VERIFICACION'
        : 'cerrar'
    );
  }

}
