import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  signal
} from '@angular/core';

import { PersonajeDetalle } from '../../modelos/personaje.model';

@Component({
  selector: 'app-carta-personaje',
  standalone: true,
  imports: [],
  templateUrl: './carta-personaje.html',
  styleUrl: './carta-personaje.css',
})

export class CartaPersonaje implements OnChanges
{
  @Input({ required: true })
  personaje!: PersonajeDetalle;

  @Input()
  puedeAnterior: boolean = false;

  @Input()
  puedeSiguiente: boolean = false;

  @Output()
  cerrar = new EventEmitter<void>();

  @Output()
  anterior = new EventEmitter<void>();

  @Output()
  siguiente = new EventEmitter<void>();

  // ESTADOS -----------------------------------------------------------------------------------------------

  readonly animacionPausada = signal<boolean>(false);
  readonly imagenDisponible = signal<boolean>(true);
  readonly vistaReverso = signal<boolean>(false);

  // ACTUALIZAR AL CAMBIAR DE PERSONAJE --------------------------------------------------------------------

  ngOnChanges(changes: SimpleChanges): void
  {
    if (changes['personaje'])
    {
      this.imagenDisponible.set(true);
      this.animacionPausada.set(false);
      this.vistaReverso.set(false);
    }
  }

  // ROTACIÓN AUTOMÁTICA ------------------------------------------------------------------------------------
  alternarAnimacion(): void 
  {
    this.animacionPausada.update((pausada) => !pausada);
  }
  // CAMBIAR ENTRE FRENTE Y REVERSO ------------------------------------------------------------------------

  alternarVista(): void
  {
    if (this.animacionPausada()) return;
    this.vistaReverso.update((vistaActual) => !vistaActual);
  }

  // CONTROL CON MOUSE --------------------------------------------------------------------------------------

  moverMouse(evento: PointerEvent, escenario: HTMLElement): void
  {
    if (evento.pointerType !== 'mouse' && evento.pointerType !== 'pen')
    {
      return;
    }

    const rectangulo = escenario.getBoundingClientRect();

    if (!rectangulo.width || !rectangulo.height)
    {
      return;
    }

    const posicionX = (evento.clientX - rectangulo.left) / rectangulo.width;
    const posicionY = (evento.clientY - rectangulo.top) / rectangulo.height;

    const limite = 14;

    escenario.style.setProperty('--rotacion-x', `${(0.5 - posicionY) * limite * 2}deg`);
    escenario.style.setProperty('--rotacion-y', `${(posicionX - 0.5) * limite * 2}deg`);
  }

  restablecerMouse(escenario: HTMLElement): void
  {
    escenario.style.setProperty('--rotacion-x', '0deg');
    escenario.style.setProperty('--rotacion-y', '0deg');
  }

  // IMAGEN -----------------------------------------------------------------------------------------------

  manejarErrorImagen(): void
  {
    this.imagenDisponible.set(false);
  }

  // NAVEGACIÓN --------------------------------------------------------------------------------------------

  mostrarAnterior(): void
  {
    if (this.puedeAnterior)
    {
      this.anterior.emit();
    }
  }

  mostrarSiguiente(): void
  {
    if (this.puedeSiguiente)
    {
      this.siguiente.emit();
    }
  }

  // CERRAR -----------------------------------------------------------------------------------------------

  cerrarCarta(): void
  {
    this.cerrar.emit();
  }
}
