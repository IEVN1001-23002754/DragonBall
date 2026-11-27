export interface MetadatosPaginacion {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
}

export interface EnlacesPaginacion {
  first: string;
  previous: string;
  next: string;
  last: string;
}

export interface RespuestaPaginada<T> {
  items: T[];
  meta: MetadatosPaginacion;
  links: EnlacesPaginacion;
}