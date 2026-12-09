import { Injectable, signal } from '@angular/core';

export interface Notificacion {
  id: number;
  tipo: 'exito' | 'advertencia' | 'error';
  titulo: string;
  mensaje: string;
  valor?: number;
  simulado?: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificacionesService {

  private secuencia = 0;

  private readonly estado = signal<Notificacion[]>([]);

  readonly notificaciones = this.estado.asReadonly();

  private readonly temporizadores = new Map<
    number, ReturnType<typeof setTimeout>
  >();

  mostrar(datos: Omit<Notificacion, 'id'>): void {

    const id = ++this.secuencia;

    this.estado.update(actuales => [
      ...actuales,
      { ...datos, id }
    ]);

    if (datos.tipo === 'exito') {
      const temporizador = setTimeout(
        () => this.cerrar(id),
        5000
      );

      this.temporizadores.set(id, temporizador);
    }
  }

  cerrar(id: number): void {

    const temporizador = this.temporizadores.get(id);

    if (temporizador !== undefined) {
      clearTimeout(temporizador);
      this.temporizadores.delete(id);
    }

    this.estado.update(actuales =>
      actuales.filter(n => n.id !== id)
    );
  }
}
