import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { finalize, Subscription } from 'rxjs';

import { DragonBallApiService } from '../servicios/dragon-ball-api.service';
import { Personaje, PersonajeDetalle } from '../modelos/personaje.model';
import { CartaPersonaje } from './carta-personaje/carta-personaje';

@Component({
  selector: 'app-componentes',
  standalone: true,
  imports: [CartaPersonaje],
  templateUrl: './componentes.html',
  styleUrl: './componentes.css',
})

export class Componentes implements OnInit, OnDestroy
{
  private readonly api = inject(DragonBallApiService);

  private solicitudLista?: Subscription;
  private solicitudDetalle?: Subscription;
  private solicitudCambioPagina?: Subscription;

  // PERSONAJES -----------------------------------------------------------------------------------------------

  readonly personajes = signal<Personaje[]>([]);
  readonly cargando = signal<boolean>(false);
  readonly error = signal<string>('');

  // FILTROS ---------------------------------------------------------------------------------------------------

  readonly terminoBusqueda = signal<string>('');
  readonly razaSeleccionada = signal<string>('');
  readonly modoFiltrado = signal<boolean>(false);

  private resultadosFiltrados: Personaje[] = [];

  readonly razas = [
    { valor: 'Human', nombre: 'Humano' },
    { valor: 'Saiyan', nombre: 'Saiyajin' },
    { valor: 'Namekian', nombre: 'Namekiano' },
    { valor: 'Majin', nombre: 'Majin' },
    { valor: 'Frieza Race', nombre: 'Raza de Freezer' },
    { valor: 'Android', nombre: 'Androide' },
    { valor: 'Jiren Race', nombre: 'Raza de Jiren' },
    { valor: 'God', nombre: 'Dios' },
    { valor: 'Angel', nombre: 'Ángel' },
    { valor: 'Evil', nombre: 'Maligno' },
    { valor: 'Nucleico', nombre: 'Nucleico' },
    { valor: 'Nucleico benigno', nombre: 'Nucleico benigno' },
    { valor: 'Unknown', nombre: 'Desconocido' }
  ];

  // PAGINACIÓN -----------------------------------------------------------------------------------------------

  readonly paginaActual = signal<number>(1);
  readonly totalPaginas = signal<number>(1);
  readonly totalPersonajes = signal<number>(0);

  private readonly limite = 12;

  readonly paginasVisibles = computed(() =>
  {
    const total = this.totalPaginas();
    const actual = this.paginaActual();
    const cantidad = 5;

    let inicio = Math.max(1, actual - Math.floor(cantidad / 2));
    let fin = Math.min(total, inicio + cantidad - 1);

    inicio = Math.max(1, fin - cantidad + 1);

    return Array.from(
      { length: fin - inicio + 1 },
      (_, i) => inicio + i
    );
  });

  // CARTA INDIVIDUAL -----------------------------------------------------------------------------------------

  readonly modalAbierto = signal<boolean>(false);
  readonly cargandoDetalle = signal<boolean>(false);
  readonly errorDetalle = signal<string>('');

  readonly personajeSolicitado = signal<Personaje | null>(null);
  readonly personajeSeleccionado = signal<PersonajeDetalle | null>(null);

  private readonly direccionPendiente = signal<-1 | 1 | null>(null);

  readonly puedeAnterior = computed(() =>
  {
    const personaje = this.personajeSolicitado();

    if (!personaje) return false;

    const indice = this.modoFiltrado()
      ? this.resultadosFiltrados.findIndex(p => p.id === personaje.id)
      : this.personajes().findIndex(p => p.id === personaje.id);

    return this.modoFiltrado()
      ? indice > 0
      : indice > 0 || (indice === 0 && this.paginaActual() > 1);
  });

  readonly puedeSiguiente = computed(() =>
  {
    const personaje = this.personajeSolicitado();

    if (!personaje) return false;

    const indice = this.modoFiltrado()
      ? this.resultadosFiltrados.findIndex(p => p.id === personaje.id)
      : this.personajes().findIndex(p => p.id === personaje.id);

    return this.modoFiltrado()
      ? indice >= 0 && indice < this.resultadosFiltrados.length - 1
      : indice >= 0 && (
          indice < this.personajes().length - 1 ||
          this.paginaActual() < this.totalPaginas()
        );
  });

  // IMÁGENES --------------------------------------------------------------------------------------------------

  readonly imagenesNoDisponibles = signal<number[]>([]);

  // INICIALIZACIÓN ------------------------------------------------------------------------------------------

  ngOnInit(): void
  {
    this.cargarPersonajes();
  }

  // NORMALIZAR TEXTO -----------------------------------------------------------------------------------------

  private normalizarTexto(texto: string): string
  {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  // IDENTIFICAR RAZAS ----------------------------------------------------------------------------------------

  private detectarRaza(texto: string): string | null
  {
    const busqueda = this.normalizarTexto(texto);

    const equivalencias: Record<string, string> = {
      'humano': 'Human',
      'humanos': 'Human',
      'human': 'Human',

      'saiyajin': 'Saiyan',
      'saiyano': 'Saiyan',
      'saiyan': 'Saiyan',
      'saiyans': 'Saiyan',

      'namekiano': 'Namekian',
      'namekianos': 'Namekian',
      'namekian': 'Namekian',

      'majin': 'Majin',

      'freezer': 'Frieza Race',
      'frieza': 'Frieza Race',
      'raza de freezer': 'Frieza Race',
      'frieza race': 'Frieza Race',

      'androide': 'Android',
      'android': 'Android',
      'androides': 'Android',

      'jiren': 'Jiren Race',
      'raza de jiren': 'Jiren Race',
      'jiren race': 'Jiren Race',

      'dios': 'God',
      'god': 'God',

      'angel': 'Angel',
      'angeles': 'Angel',
      'evil': 'Evil',
      'maligno': 'Evil',

      'nucleico': 'Nucleico',
      'nucleico benigno': 'Nucleico benigno',

      'desconocido': 'Unknown',
      'unknown': 'Unknown'
    };

    return equivalencias[busqueda] ?? null;
  }

  // CONSULTAR PERSONAJES -------------------------------------------------------------------------------------

  cargarPersonajes(pagina: number = 1): void
  {
    if (pagina < 1 || pagina > this.totalPaginas()) return;

    this.solicitudLista?.unsubscribe();
    this.cargando.set(true);
    this.error.set('');
    this.modoFiltrado.set(false);

    this.resultadosFiltrados = [];
    this.personajes.set([]);

    this.solicitudLista = this.api
      .obtenerPersonajes(pagina, this.limite)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({

        next: (respuesta) =>
        {
          this.personajes.set(respuesta.items);
          this.paginaActual.set(respuesta.meta.currentPage);
          this.totalPaginas.set(respuesta.meta.totalPages);
          this.totalPersonajes.set(respuesta.meta.totalItems);
        },

        error: (error: unknown) =>
        {
          console.error('Error al consultar personajes:', error);

          this.error.set(
            'No fue posible cargar los personajes. Comprueba tu conexión e inténtalo nuevamente.'
          );
        }
      });
  }

  // ACTUALIZAR BÚSQUEDA --------------------------------------------------------------------------------------

  actualizarBusqueda(evento: Event): void
  {
    const input = evento.target as HTMLInputElement;
    this.terminoBusqueda.set(input.value);
  }

  // CAMBIAR RAZA ---------------------------------------------------------------------------------------------

  cambiarRaza(evento: Event): void
  {
    const select = evento.target as HTMLSelectElement;
    this.razaSeleccionada.set(select.value);

    this.aplicarFiltros();
  }

  // APLICAR FILTROS ------------------------------------------------------------------------------------------

  aplicarFiltros(): void
  {
    const texto = this.terminoBusqueda().trim();
    const razaSeleccionada = this.razaSeleccionada();
    const razaDetectada = razaSeleccionada ? null : this.detectarRaza(texto);

    const nombre = razaDetectada ? '' : texto;
    const raza = razaSeleccionada || razaDetectada || '';

    if (!nombre && !raza)
    {
      this.cargarPersonajes(1);
      return;
    }

    this.solicitudLista?.unsubscribe();

    this.cargando.set(true);
    this.error.set('');
    this.personajes.set([]);

    this.solicitudLista = this.api
      .filtrarPersonajes(nombre, raza)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({

        next: (resultados) =>
        {
          this.modoFiltrado.set(true);
          this.resultadosFiltrados = resultados;

          this.totalPersonajes.set(resultados.length);
          this.totalPaginas.set(Math.max(1, Math.ceil(resultados.length / this.limite)));
          this.paginaActual.set(1);

          this.personajes.set(
            resultados.slice(0, this.limite)
          );
        },

        error: (error: unknown) =>
        {
          console.error('Error al filtrar personajes:', error);

          this.error.set(
            'No fue posible realizar la búsqueda. Inténtalo nuevamente.'
          );
        }
      });
  }

  // LIMPIAR FILTROS ------------------------------------------------------------------------------------------

  limpiarFiltros(): void
  {
    this.terminoBusqueda.set('');
    this.razaSeleccionada.set('');

    this.cargarPersonajes(1);
  }

  // PAGINACIÓN -----------------------------------------------------------------------------------------------

  irAPagina(pagina: number): void
  {
    if (
      pagina < 1 ||
      pagina > this.totalPaginas() ||
      this.cargando()
    )
    {
      return;
    }

    if (!this.modoFiltrado())
    {
      this.cargarPersonajes(pagina);
      return;
    }

    const inicio = (pagina - 1) * this.limite;

    this.paginaActual.set(pagina);

    this.personajes.set(
      this.resultadosFiltrados.slice(inicio, inicio + this.limite)
    );
  }

  paginaAnterior(): void
  {
    this.irAPagina(this.paginaActual() - 1);
  }

  paginaSiguiente(): void
  {
    this.irAPagina(this.paginaActual() + 1);
  }

  primeraPagina(): void
  {
    this.irAPagina(1);
  }

  ultimaPagina(): void
  {
    this.irAPagina(this.totalPaginas());
  }

  reintentar(): void
  {
    if (this.terminoBusqueda() || this.razaSeleccionada())
    {
      this.aplicarFiltros();
    }
    else
    {
      this.cargarPersonajes(this.paginaActual());
    }
  }

  // CONSULTAR PERSONAJE INDIVIDUAL ---------------------------------------------------------------------------

  seleccionarPersonaje(personaje: Personaje): void
  {
    this.solicitudCambioPagina?.unsubscribe();
    this.direccionPendiente.set(null);
    this.modalAbierto.set(true);

    this.consultarDetalle(personaje);
  }

  private consultarDetalle(personaje: Personaje): void
  {
    this.solicitudDetalle?.unsubscribe();

    this.personajeSolicitado.set(personaje);
    this.personajeSeleccionado.set(null);

    this.cargandoDetalle.set(true);
    this.errorDetalle.set('');

    this.solicitudDetalle = this.api
      .obtenerPersonajePorId(personaje.id)
      .pipe(finalize(() => this.cargandoDetalle.set(false)))
      .subscribe({

        next: (detalle) =>
        {
          this.personajeSeleccionado.set(detalle);
        },

        error: (error: unknown) =>
        {
          console.error('Error al consultar personaje individual:', error);

          this.errorDetalle.set(
            'No fue posible recuperar la información completa de este personaje.'
          );
        }
      });
  }

  reintentarDetalle(): void
  {
    const direccion = this.direccionPendiente();

    if (direccion !== null)
    {
      this.cargarPaginaEntreCartas(
        this.paginaActual() + direccion,
        direccion
      );

      return;
    }

    const personaje = this.personajeSolicitado();

    if (personaje)
    {
      this.consultarDetalle(personaje);
    }
  }

  // CAMBIAR DE PERSONAJE -------------------------------------------------------------------------------------

  cambiarPersonaje(direccion: -1 | 1): void
  {
    const actual = this.personajeSolicitado();

    if (!actual || this.cargandoDetalle()) return;

    // NAVEGACIÓN DE RESULTADOS FILTRADOS

    if (this.modoFiltrado())
    {
      const indice = this.resultadosFiltrados.findIndex(p => p.id === actual.id);
      const nuevoIndice = indice + direccion;
      const siguiente = this.resultadosFiltrados[nuevoIndice];

      if (!siguiente) return;

      const nuevaPagina = Math.floor(nuevoIndice / this.limite) + 1;

      if (nuevaPagina !== this.paginaActual())
      {
        const inicio = (nuevaPagina - 1) * this.limite;

        this.paginaActual.set(nuevaPagina);

        this.personajes.set(
          this.resultadosFiltrados.slice(inicio, inicio + this.limite)
        );
      }

      this.seleccionarPersonaje(siguiente);
      return;
    }

    // NAVEGACIÓN NORMAL

    const lista = this.personajes();
    const indice = lista.findIndex(p => p.id === actual.id);

    if (indice < 0) return;

    const nuevoIndice = indice + direccion;

    if (nuevoIndice >= 0 && nuevoIndice < lista.length)
    {
      this.seleccionarPersonaje(lista[nuevoIndice]);
      return;
    }

    const nuevaPagina = this.paginaActual() + direccion;

    if (nuevaPagina < 1 || nuevaPagina > this.totalPaginas()) return;

    this.cargarPaginaEntreCartas(nuevaPagina, direccion);
  }

  // CONSULTAR PÁGINA CONTIGUA -----------------------------------------------------------------------------

  private cargarPaginaEntreCartas(pagina: number, direccion: -1 | 1): void
  {
    this.solicitudDetalle?.unsubscribe();
    this.solicitudCambioPagina?.unsubscribe();

    this.direccionPendiente.set(direccion);

    this.personajeSeleccionado.set(null);
    this.cargandoDetalle.set(true);
    this.errorDetalle.set('');

    this.solicitudCambioPagina = this.api
      .obtenerPersonajes(pagina, this.limite)
      .subscribe({

        next: (respuesta) =>
        {
          this.personajes.set(respuesta.items);
          this.paginaActual.set(respuesta.meta.currentPage);
          this.totalPaginas.set(respuesta.meta.totalPages);
          this.totalPersonajes.set(respuesta.meta.totalItems);

          const nuevoPersonaje = direccion === 1
            ? respuesta.items[0]
            : respuesta.items[respuesta.items.length - 1];

          if (!nuevoPersonaje)
          {
            this.cargandoDetalle.set(false);
            this.errorDetalle.set('No se encontró otro personaje disponible.');
            return;
          }

          this.direccionPendiente.set(null);
          this.consultarDetalle(nuevoPersonaje);
        },

        error: (error: unknown) =>
        {
          console.error('Error al cambiar de página:', error);

          this.cargandoDetalle.set(false);

          this.errorDetalle.set(
            'No fue posible cargar el siguiente personaje.'
          );
        }
      });
  }

  // CERRAR CARTA ---------------------------------------------------------------------------------------------

  cerrarCarta(): void
  {
    if (!this.modalAbierto()) return;

    this.solicitudDetalle?.unsubscribe();
    this.solicitudCambioPagina?.unsubscribe();

    this.modalAbierto.set(false);

    this.personajeSolicitado.set(null);
    this.personajeSeleccionado.set(null);

    this.direccionPendiente.set(null);

    this.cargandoDetalle.set(false);
    this.errorDetalle.set('');
  }

  @HostListener('document:keydown.escape')
  manejarEscape(): void
  {
    this.cerrarCarta();
  }

  // CONTROL DE IMÁGENES --------------------------------------------------------------------------------------

  manejarErrorImagen(id: number): void
  {
    this.imagenesNoDisponibles.update(
      imagenes => imagenes.includes(id)
        ? imagenes
        : [...imagenes, id]
    );
  }

  // LIBERAR SUSCRIPCIONES ------------------------------------------------------------------------------------

  ngOnDestroy(): void
  {
    this.solicitudLista?.unsubscribe();
    this.solicitudDetalle?.unsubscribe();
    this.solicitudCambioPagina?.unsubscribe();
  }
}
