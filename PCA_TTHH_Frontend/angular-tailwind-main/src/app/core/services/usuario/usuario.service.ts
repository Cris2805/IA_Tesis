
import { Injectable, } from '@angular/core';

import { Router } from '@angular/router';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadRegistroUsuario } from '../../models/registro/EntidadRegistroUsuario';
import { EntidadBusqueda } from '../../models/obtencion/EntidadBusqueda';
import { EntidadActualizarUsuario } from '../../models/actualizar/EntidadActualizarUsuario';
import { EntidadActualizarContrasenia } from '../../models/actualizar/EntidadActualizarContrasenia';
import { Observable } from 'rxjs';
import { MenuService } from 'src/app/modules/layout/services/menu.service';
import { EntidadObtenerMiUsuario } from '../../models/obtencion/EntidadObtenerMiUsuario';
import { EntidadActualizarMisDatosPersonales } from '../../models/actualizar/EntidadActualizarMisDatosPersonales';
import { EntidadRegistroCapacitacion } from '../../models/registro/EntidadRegistroCapacitacion';
import { EntidadActualizarCapacitacion } from '../../models/actualizar/EntidadActualizarCapacitacion';
import { EntidadRegistroEstudio } from '../../models/registro/EntidadRegistroEstudio';
import { EntidadActualizarEstudio } from '../../models/actualizar/EntidadActualizarEstudio';
import { EntidadRegistroLlamadoAtencion } from '../../models/registro/EntidadRegistroLlamadoAtencion';
import { EntidadActualizarLlamadoAtencion } from '../../models/actualizar/EntidadActualizarLlmadoAtencion';
import { EntidadRegistroCargaFamiliar } from '../../models/registro/EntidadRegistroCargaFamiliar';
import { EntidadActualizarCargaFamiliar } from '../../models/actualizar/EntidadActualizarCargaFamiliar';
import { EntidadRegistroHistorialEmpresa } from '../../models/registro/EntidadRegistroHistorialEmpresa';
import { EntidadActualizarHistorialEmpresa } from '../../models/actualizar/EntidadActualizarHistorialEmpresa';
import { EntidadActualizarInformacionHSE, EntidadLicencia,EntidadLiberacion } from '../../models/actualizar/EntidadActualizarInformacionHSE';
import { EntidadRegistroExperienciaLaboral } from '../../models/registro/EntidadRegistroExperienciaLaboral';
import { EntidadActualizarExperienciaLaboral } from '../../models/actualizar/EntidadActualizarExperienciaLaboral';


@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  public identity?: any;
  public token: any;

  constructor(public router: Router, public peticiones: PeticionesService, public _servicioMenu:MenuService) { }


   autenticarUsuario(usuario: any, getHash: string) {
     if (getHash) {
       usuario.getHash = getHash;
     }
     let params = JSON.stringify(usuario);
     return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('autenticarUsuario', params)
   }



   /// configuracion
  registrarUsuario(usuario: EntidadRegistroUsuario, foto: any) {
    const fd = new FormData();
    fd.append('usuario', JSON.stringify(usuario));
    fd.append('foto', foto);
    return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>('registrarUsuario', fd);
  }

  obtenerAreas() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerAreas')
  }

  obtenerCargos(id:number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerCargos/${id}`)
  }


  obtenerSistemas() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerSistemas')
  }

  obtenerRoles(id:number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerRoles/${id}`)
  }
  
 
  obtenerUsuarios(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerUsuarios`, busqueda)
  }

  contarTotalUsuarios(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalUsuarios`, busqueda)
  }

  exportarUsuariosCompletos(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`exportar-usuarios-completos`, busqueda)
  }

  obtenerUsuariosPorArea(idArea: number, busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerUsuariosPorArea/${idArea}`, busqueda);
  }

  contarTotalUsuariosPorArea(idArea: number, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalUsuariosPorArea/${idArea}`, busqueda);
  }
  obtenerUsuario(idUsuario: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerUsuario/${idUsuario}`)
  }


  
  actualizarUsuario(id:number, usuario: EntidadActualizarUsuario, foto: any) {
    const fd = new FormData();
    fd.append('usuario', JSON.stringify(usuario));
    fd.append('foto', foto);
    return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`actualizarUsuario/${id}`, fd);
}


eliminarRol(idUsuarioRol:any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarRol/${idUsuarioRol}`)
}


actualizarEstadoUsuario(id:any, estado:any) {
  return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarEstadoUsuario/${id}/${estado}`,"")
}


// mi suuario
actualizarContrasenia(idUsuario: any, entidadContrasenia: EntidadActualizarContrasenia) {
  let params = JSON.stringify(entidadContrasenia);
  return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarContrasenia/${idUsuario}`, params)
}

recuperarContrasenia(idUsuario: any, entidadContrasenia: EntidadActualizarContrasenia) {
  let params = JSON.stringify(entidadContrasenia);
  return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`recuperarContrasenia/${idUsuario}`, params)
}

obtenerUsuariosActivos() {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(
    'obtener-usuarios-activos',
    {}
  );
}

obtenerMiUsuario(idUsuario: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerMiUsuario/${idUsuario}`)
}

  
actualizarMisDatosPersonales(id:number, miUsuario: EntidadActualizarMisDatosPersonales, archivoCI:any) {
   const fd = new FormData();
   fd.append('usuario', JSON.stringify(miUsuario));
   fd.append('archivoCI', archivoCI);
  return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(`actualizarMisDatosPersonales/${id}`, fd);
}


obtenerCapacitaciones(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerCapacitaciones/${id}`, busqueda)
}

contarTotalCapacitaciones(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalCapacitaciones/${id}`, busqueda)
}


registrarCapacitacion(miCapacitacion: EntidadRegistroCapacitacion, archivoCapacitacion: any) {
  const fd = new FormData();
  fd.append('capacitacion', JSON.stringify(miCapacitacion));
  fd.append('archivoCapacitacion', archivoCapacitacion);
  
  return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`registrarCapacitacion`, fd);
}



obtenerCapacitacion(idCapacitacion: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerCapacitacion/${idCapacitacion}`)
}


actualizarCapacitacion(idCapacitacion: number, miCapacitacion: EntidadActualizarCapacitacion, archivoCapacitacion: any) {
  const fd = new FormData();
  fd.append('capacitacion', JSON.stringify(miCapacitacion));
  fd.append('archivoCapacitacion', archivoCapacitacion);
  

  return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(`actualizarCapacitacion/${idCapacitacion}`, fd);
}



eliminarCapacitacion(idCapacitacion:any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarCapacitacion/${idCapacitacion}`)
}


//  estudio

registrarEstudio( miEstudio: EntidadRegistroEstudio) {
  let params = JSON.stringify(miEstudio)
 return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`registrarEstudio`, params);
}

actualizarEstudio(idEstudio:number, capacitacion: EntidadActualizarEstudio) {
  let params = JSON.stringify(capacitacion)
 return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarEstudio/${idEstudio}`, params);
}

obtenerCargasFamiliares(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerCargasFamiliares/${id}`, busqueda)
}

contarTotalCargasFamiliares(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalCargasFamiliares/${id}`, busqueda)
}

obtenerCargaFamiliar(idCargaFamiliar: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerCargaFamiliar/${idCargaFamiliar}`)
}


eliminarCargaFamiliar(idCargaFamiliar:any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarCargaFamiliar/${idCargaFamiliar}`)
}


// cargas familaires


registrarCargaFamiliar( cargaFamiliar: EntidadRegistroCargaFamiliar,archivoCICargaFamiliar:any ) {
  const fd = new FormData();
  fd.append('cargaFamiliar', JSON.stringify(cargaFamiliar));
  fd.append('archivoCICargaFamiliar', archivoCICargaFamiliar);

 return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`registrarCargaFamiliar`, fd);
}


actualizarCargaFamiliar(idCargaFamiliar:number, cargaFamiliar: EntidadActualizarCargaFamiliar, archivoCICargaFamiliar:any) {
  const fd = new FormData();
  fd.append('cargaFamiliar', JSON.stringify(cargaFamiliar));
  fd.append('archivoCICargaFamiliar', archivoCICargaFamiliar);
 return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(`actualizarCargaFamiliar/${idCargaFamiliar}`, fd);
}

// Reporte de Hijos
obtenerHijosFamiliares(busqueda: any) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerHijosFamiliares`, busqueda);
}

contarTotalHijosFamiliares(busqueda: any) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalHijosFamiliares`, busqueda);
}

obtenerEstudios(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerEstudios/${id}`, busqueda)
}

contarTotalEstudios(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalEstudios/${id}`, busqueda)
}

obtenerEstudio(idEstudio: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerEstudio/${idEstudio}`)
}


eliminarEstudio(idEstudio:any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarEstudio/${idEstudio}`)
}



// admisnitrador 
obtenerTodaInformacionUsuario(idUsuario: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerTodaInformacionUsuario/${idUsuario}`)
}

//  Llamado de atencion

registrarLlamadoAtencion(llamadoAtencion:EntidadRegistroLlamadoAtencion){
  let params = JSON.stringify(llamadoAtencion)
 return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`registrarLlamadoAtencion`, params);
}

obtenerLlamadosAtencion(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerLlamadosAtencion/${id}`, busqueda)
}

contarTotalLlamadosAtencion(id:any,busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalLlamadosAtencion/${id}`, busqueda)
}

obtenerLlamadoAtencion(idEstudio: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerLlamadoAtencion/${idEstudio}`)
}


actualizarLlamadoAtencion(idLlamadoAtencion:number, llamadoAtencion: EntidadActualizarLlamadoAtencion) {
  let params = JSON.stringify(llamadoAtencion)
 return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarLlamadoAtencion/${idLlamadoAtencion}`, params);
}




// Historial empresa




registrarHistorialEmpresa(historialEmpresa: EntidadRegistroHistorialEmpresa, archivoContrato:any, archivoActaFiniquito?: any) {
  const fd = new FormData();
  fd.append('historialEmpresa', JSON.stringify(historialEmpresa));
  if (archivoContrato) fd.append('archivoContrato', archivoContrato);
  if (archivoActaFiniquito) fd.append('archivoActaFiniquito', archivoActaFiniquito);
  return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`registrarHistorialEmpresa`, fd);
}

obtenerHistorialesEmpresa(id: any, busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerHistorialesEmpresa/${id}`, busqueda);
}

contarTotalHistorialesEmpresa(id: any, busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalHistorialesEmpresa/${id}`, busqueda);
}

obtenerHistorialEmpresa(idHistorial: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerHistorialEmpresa/${idHistorial}`);
}

actualizarHistorialEmpresa(idHistorial: number, historialEmpresa: EntidadActualizarHistorialEmpresa, archivoContrato:any, archivoActaFiniquito?: any) {
  const fd = new FormData();
  fd.append('historialEmpresa', JSON.stringify(historialEmpresa));
  if (archivoContrato) fd.append('archivoContrato', archivoContrato);
  if (archivoActaFiniquito) fd.append('archivoActaFiniquito', archivoActaFiniquito);
  return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(`actualizarHistorialEmpresa/${idHistorial}`, fd);
}

eliminarHistorialEmpresa(idHistorialEmpresa: any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarHistorialEmpresa/${idHistorialEmpresa}`);
}
// Informacion hse
actualizarInformacionHSE(
  idUsuario: number,
  entidadActualizarInformacionHSE: EntidadActualizarInformacionHSE,
  vLicencias: EntidadLicencia[],
  vLiberaciones: EntidadLiberacion[],
  vVacunas: any[],
  vCertificaciones: any[],
  archivoManejoDefensivo?: File | null,
  archivoCertificadoManejo?: File | null
) {
  const fd = new FormData();

  fd.append('entidadActualizarInformacionHSE', JSON.stringify(entidadActualizarInformacionHSE));
  fd.append('vLicencias', JSON.stringify(vLicencias));
  fd.append('vLiberaciones', JSON.stringify(vLiberaciones));
  fd.append('vVacunas', JSON.stringify(vVacunas));
  fd.append('vCertificaciones', JSON.stringify(vCertificaciones));

  if (archivoManejoDefensivo) {
    fd.append('archivoManejoDefensivo', archivoManejoDefensivo);
  }

  if (archivoCertificadoManejo) {
    fd.append('archivoCertificadoManejo', archivoCertificadoManejo);
  }

  // Archivos de licencias
  vLicencias.forEach((lic: any) => {
    if (lic._archivo) {
      fd.append('archivosLicencias', lic._archivo);
    }
  });

  // Archivos de liberaciones
  vLiberaciones.forEach((lib: any) => {
    if (lib._archivo) {
      fd.append('archivosLiberaciones', lib._archivo);
    }
  });

  // Archivos de certificaciones
  vCertificaciones.forEach((cert: any) => {
    if (cert._archivo) {
      fd.append('archivosCertificaciones', cert._archivo);
    }
  });

  return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(
    `actualizarInformacionHSE/${idUsuario}`,
    fd
  );
}
listarTiposVacunas() {
  return this.peticiones.ejecutarQueryGet<any>('tipos-vacunas');
}
listarTiposCertificacionesHabilitantes() {
  return this.peticiones.ejecutarQueryGet<any>('tipos-certificaciones-habilitantes');
}

obtenerReporteVacunas() {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('reporte-vacunas', {});
}

//expereiencia laboral
obtenerExperienciasLaborales(id: any, busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerExperienciasLaborales/${id}`, busqueda)
}

contarTotalExperienciasLaborales(id: any, busqueda: EntidadBusqueda) {
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalExperienciasLaborales/${id}`, busqueda)
}

obtenerExperienciaLaboral(idExperienciaLaboral: number) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerExperienciaLaboral/${idExperienciaLaboral}`)
}

eliminarExperienciaLaboral(idExperienciaLaboral: any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarExperienciaLaboral/${idExperienciaLaboral}`)
}

registrarExperienciaLaboral(experienciaLaboral: EntidadRegistroExperienciaLaboral, archivoDocumento: any) {
  const fd = new FormData();
  fd.append('experienciaLaboral', JSON.stringify(experienciaLaboral));
  if (archivoDocumento) {
    fd.append('archivoDocumento', archivoDocumento);
  }
  return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`registrarExperienciaLaboral`, fd);
}

actualizarExperienciaLaboral(idExperienciaLaboral: number, experienciaLaboral: EntidadActualizarExperienciaLaboral, archivoDocumento: any) {
  const fd = new FormData();
  fd.append('experienciaLaboral', JSON.stringify(experienciaLaboral));
  if (archivoDocumento) {
    fd.append('archivoDocumento', archivoDocumento);
  }
  return this.peticiones.ejecutarQueryPutArchivos<EntidadRespuesta>(`actualizarExperienciaLaboral/${idExperienciaLaboral}`, fd);
}

// IDIOMAS
obtenerIdiomasUsuario(idUsuario: any) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerIdiomasUsuario/${idUsuario}`);
}

obtenerIdiomaUsuario(idIdioma: any) {
  return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerIdiomaUsuario/${idIdioma}`);
}

registrarIdiomaUsuario(entidad: any) {
  let params = JSON.stringify(entidad);
  return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('registrarIdiomaUsuario', params);
}

actualizarIdiomaUsuario(idIdioma: any, entidad: any) {
  let params = JSON.stringify(entidad);
  return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarIdiomaUsuario/${idIdioma}`, params);
}

eliminarIdiomaUsuario(idIdioma: any) {
  return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarIdiomaUsuario/${idIdioma}`);
}


// usuario

actualizarEstadoLlamadoAtencion(id:any, estado:any) {
  return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarEstadoLlamadoAtencion/${id}/${estado}`,"")
}


generarCV(datosUsuario: any): Observable<Blob> {
  let params = JSON.stringify(datosUsuario);
  return this.peticiones.ejecutarQueryPostBlob('generar-cv', params);
}


getIdentity() {
  let identity = localStorage.getItem("IdentityCOMPANYPCA");

  if (identity && identity != "undefined" && identity != "null") {
    try {
      this.identity = JSON.parse(identity);
    } catch (e) {
      this.identity = null;
    }
  } else {
    this.identity = null;
  }

  return this.identity;
}

getToken() {
  let token = localStorage.getItem("TokenCOMPANYPCA");
  if (token && token != "undefined" && token != "null") {
    try {
      this.token = JSON.parse(token);
    } catch (e) {
      this.token = null;
    }
  } else {
    this.token = null;
  }
  return this.token;
}


async salir() {
  this._servicioMenu.resetMenu()
  localStorage.removeItem("IdentityCOMPANYPCA");
  localStorage.removeItem("TokenCOMPANYPCA");
  this.identity = null;
  this.token = null;
}



  

}