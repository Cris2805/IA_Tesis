import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';

@Injectable({
  providedIn: 'root'
})
export class DocumentoService {

  constructor(
    public router: Router, 
    public peticiones: PeticionesService
  ) { }

  // Obtener documentos (con filtro opcional por categoría)
  obtenerDocumentos(categoria?: 'MANUAL' | 'EMPRESA') {
    if (categoria) {
      return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerDocumentos?categoria=${categoria}`);
    }
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerDocumentos');
  }

  // Crear documento con archivo
  crearDocumento(nombre: string, categoria: 'MANUAL' | 'EMPRESA', archivo: File) {
    const fd = new FormData();
    fd.append('nombre', nombre);
    fd.append('categoria', categoria);
    fd.append('archivo', archivo);
    return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>('crearDocumento', fd);
  }

  eliminarDocumento(id: number) {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarDocumento/${id}`);
  }
}