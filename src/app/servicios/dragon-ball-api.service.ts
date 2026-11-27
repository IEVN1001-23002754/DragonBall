import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Personaje, PersonajeDetalle } from '../modelos/personaje.model';
import { RespuestaPaginada } from '../modelos/respuesta-api.model';

@Injectable({
  providedIn: 'root'
})

export class DragonBallApiService
{
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://dragonball-api.com/api';

  // CONSULTAR PERSONAJES PAGINADOS

  obtenerPersonajes(pagina: number = 1, limite: number = 12): Observable<RespuestaPaginada<Personaje>>
  {
    const parametros = new HttpParams()
      .set('page', pagina.toString())
      .set('limit', limite.toString());

    return this.http.get<RespuestaPaginada<Personaje>>(
      `${this.apiUrl}/characters`,
      { params: parametros }
    );
  }

  // FILTRAR POR NOMBRE Y/O RAZA

  filtrarPersonajes(nombre: string = '', raza: string = ''): Observable<Personaje[]>
  {
    let parametros = new HttpParams();

    if (nombre.trim())
    {
      parametros = parametros.set('name', nombre.trim());
    }

    if (raza.trim())
    {
      parametros = parametros.set('race', raza.trim());
    }

    return this.http.get<Personaje[]>(
      `${this.apiUrl}/characters`,
      { params: parametros }
    );
  }

  // CONSULTAR PERSONAJE INDIVIDUAL

  obtenerPersonajePorId(id: number): Observable<PersonajeDetalle>
  {
    return this.http.get<PersonajeDetalle>(
      `${this.apiUrl}/characters/${id}`
    );
  }
}
