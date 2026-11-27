export interface Personaje {
  id: number;
  name: string;
  ki: string;
  maxKi: string;
  race: string;
  gender: string;
  description: string;
  image: string;
  affiliation: string;
}

export interface PlanetaOrigen {
  id: number;
  name: string;
  isDestroyed: boolean;
  description: string;
  image: string;
}

export interface Transformacion {
  id: number;
  name: string;
  image: string;
  ki: string;
}

export interface PersonajeDetalle extends Personaje {
  originPlanet?: PlanetaOrigen | null;
  transformations?: Transformacion[];
}