export interface ProductoImagen {
  id: string;
  nombre: string | null;
  url: string;
  favorita: boolean;
}

export interface Producto {
  alegraId: string;
  nombre: string;
  referencia: string | null;
  imagenes: ProductoImagen[];
}

export interface ProductoHttpResponse {
  success: true;
  data: Producto;
}
