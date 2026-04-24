import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../constants/global';

@Injectable({
  providedIn: 'root'
})
export class NotificacionService {

  constructor(private http: HttpClient) {}

  notificarGerente(datos: { nombre: string; tipoPermiso: string }) {
    return this.http.post(environment.n8nWebhookGerente, datos);
  }
}
