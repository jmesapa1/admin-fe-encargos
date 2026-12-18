import { HttpEventType, HttpInterceptorFn } from '@angular/common/http';


import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { Observable, finalize, tap } from 'rxjs';

@Injectable()
export class LoadingInterceptor implements HttpInterceptor {
  private countRequest = 0;
  constructor(
    private ngxService: NgxUiLoaderService
  ) {}



  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const ruta = request.url.split('?')[0].replace(/\/+$/, '');
    const sincronizacionSinBloqueo = request.method === 'POST' &&
      ruta.endsWith('/sincronizacion/ejecutar');
    const consultaMonitorSinBloqueo = request.method === 'GET' &&
      /\/api\/(pedidos|compras)$/.test(ruta);

    const consultaActividadSinBloqueo = request.method === 'GET' &&
      ruta.endsWith('/tracking/actividad');

    if (sincronizacionSinBloqueo || consultaMonitorSinBloqueo || consultaActividadSinBloqueo) {
      return next.handle(request);
    }

    const esConsultaDeSaldos = request.method === 'GET' &&
      /\/ingresos-gastos\/cuentas\/?(?:\?.*)?$/.test(request.url);
    if (esConsultaDeSaldos) {
      return next.handle(request);
    }

    this.ngxService.start();
    console.log("LLAMADO AL BAKEND")
    return next.handle(request)
      .pipe(
        finalize(() => {
          console.log("LLAMADO AL BAKEND")
          this.ngxService.stop()
        })
      );
  }
}
