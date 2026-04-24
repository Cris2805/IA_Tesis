import { Injectable } from '@angular/core';
import Swal from 'sweetalert2'
@Injectable({
  providedIn: 'root'
})
export class Mensajes {

  constructor() { }

  mensajeError(Mensaje: any) {
    Swal.fire({
      customClass:{
          confirmButton:'inline-flex  items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold leading-6 text-primary-foreground shadow transition duration-150 ease-in-out'
        },
      title: "Error",
      text: Mensaje,
      icon: 'error',
      confirmButtonText: 'Ok'
    })

  }


  mensajeCorrecto(Mensaje: any) {
    Swal.fire({
      customClass:{
          confirmButton:'inline-flex  items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold leading-6 text-primary-foreground shadow transition duration-150 ease-in-out'
      },
      title: "Correcto",
      text: Mensaje,
      icon: 'success',
      confirmButtonText: 'Ok'
    })

  }

  mensajeExitoso(Mensaje: any) {
    Swal.fire({
      customClass:{
          confirmButton:'inline-flex  items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold leading-6 text-primary-foreground shadow transition duration-150 ease-in-out'
      },
      title: "Exitoso",
      text: Mensaje,
      icon: 'success',
      confirmButtonText: 'Ok'
    })
  }

  mensajeAdvertencia(Mensaje: any) {
    Swal.fire({
      customClass:{
          confirmButton:'inline-flex  items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold leading-6 text-primary-foreground shadow transition duration-150 ease-in-out'
      },
      title: "Advertencia",
      text: Mensaje,
      icon: 'warning',
      confirmButtonText: 'Ok'
    })
  }

  async mensajeConfirmacion(titulo: string, texto: string): Promise<boolean> {
    const result = await Swal.fire({
      customClass:{
          confirmButton:'inline-flex  items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold leading-6 text-primary-foreground shadow transition duration-150 ease-in-out mr-2',
          cancelButton:'inline-flex  items-center rounded-md bg-gray-300 px-4 py-2 text-sm font-semibold leading-6 text-gray-700 shadow transition duration-150 ease-in-out'
      },
      title: titulo,
      text: texto,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí',
      cancelButtonText: 'No'
    });
    return result.isConfirmed;
  }
}