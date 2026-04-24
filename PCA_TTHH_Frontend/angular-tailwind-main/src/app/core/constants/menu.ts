import { MenuItem } from '../models/plantilla/menu.model';

export class Menu {
  public static pages: MenuItem[] = [

    {
      group: 'TTHH',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/user-circle.svg',
          label: 'Mi perfil',
          route: '/mi-perfil',
          children: [
            { label: 'General', route: '/mi-perfil/general' },
            { label: 'Personal', route: '/mi-perfil/personal' },
            { label: 'Historial Empresa', route: '/mi-perfil/historial-empresa' },
            { label: 'Cargas familiares', route: '/mi-perfil/cargas-familiares' },
            { label: 'Capacitacion', route: '/mi-perfil/capacitacion' },
            { label: 'Estudios', route: '/mi-perfil/estudios' },
            { label: 'Llamados de atencion', route: '/mi-perfil/llamados-atencion' },
            { label: 'Idiomas', route: '/mi-perfil/idiomas' },
            { label: 'QHSE', route: '/mi-perfil/hse' },
            { label: 'Experiencia', route: '/mi-perfil/experiencia' },
            { label: 'Hoja de vida', route: '/mi-perfil/mi-cv' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Asistencia',
          route: '/asistencia',
          children: [
            { label: 'Marcar Asistencia', route: '/asistencia/asistencias' },
            { label: 'Permisos', route: '/asistencia/permisos' },
            { label: 'Registro de Alimentacion', route: '/asistencia/registro-alimentacion' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/document-text.svg',
          label: 'Documentos',
          route: '/documentos-usuario',
          children: [
            { label: 'Manuales de Usuario', route: '/documentos-usuario/manuales-usuario' },
            { label: 'Documentos de Empresa', route: '/documentos-usuario/documentos-empresa' },
          ],
        },
      ],
    },

    {
      group: 'Jefe de area',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/user-circle.svg',
          label: 'Personal',
          route: '/personal-jefe',
          children: [
            { label: 'Listado personal', route: '/personal-jefe/listado-personal-jefe' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Asistencia',
          route: '/asistencia-jefe',
          children: [
            { label: 'Permisos', route: '/asistencia-jefe/solicitud-permisos-jefe' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/asist.svg',
          label: 'Reportes',
          route: '/reportes-jefe',
          children: [
            { label: 'Reporte de Alimentacion', route: '/reportes-jefe/alimentacion' },
          ],
        },
      ],
    },

    {
      group: 'Administrador TTHH',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/user-circle.svg',
          label: 'Personal',
          route: '/personal',
          children: [
            { label: 'Nuevo personal', route: '/personal/registro-nuevo-personal' },
            { label: 'Listado personal', route: '/personal/listado-personal' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Asistencia',
          route: '/asistencia-tthh',
          children: [
            { label: 'Permisos', route: '/asistencia-tthh/solicitud-permisos-tthh' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/asist.svg',
          label: 'Reportes',
          route: '/reportes-admin',
          children: [
            { label: 'Reporte de Marcaciones', route: '/reportes-admin/marcaciones' },
            { label: 'Reporte Proximas Evaluaciones', route: '/reportes-admin/evaluaciones' },
            { label: 'Reporte Liberaciones QHSE', route: '/reportes-admin/liberaciones' },
            { label: 'Reporte Vacunacion', route: '/reportes-admin/vacunas' },
            { label: 'Reporte de Alimentacion', route: '/reportes-admin/alimentacion' },
            { label: 'Personal en Riesgo', route: '/reportes-admin/listado-riesgo' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/clock.svg',
          label: 'Horarios',
          route: '/horarios-admin',
          children: [
            { label: 'Gestionar Horarios', route: '/horarios-admin/gestionar-horarios' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/clock.svg',
          label: 'Locales',
          route: '/horarios-admin',
          children: [
            { label: 'Gestionar Locales', route: '/horarios-admin/gestionar-locales' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/view-grid.svg',
          label: 'Matrices IESS',
          route: '/matrices-admin',
          children: [
            { label: 'Avisos de Entrada', route: '/matrices-admin/entradas' },
            { label: 'Avisos de Salida', route: '/matrices-admin/salidas' },
            { label: 'Listado de Contratos', route: '/matrices-admin/contratos' },
            { label: 'Historial Laboral', route: '/matrices-admin/historial-laboral' },
            { label: 'Hijos', route: '/matrices-admin/hijos' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/users.svg',
          label: 'Indicadores RRHH',
          route: '/matrices-admin',
          children: [
            { label: 'Ausentismo Laboral',    route: '/matrices-admin/ausentismo'       },
            { label: 'Capacitacion Laboral',  route: '/matrices-admin/capacitacion'     },
            { label: 'Rotacion de Personal',  route: '/matrices-admin/rotacion'         },
            { label: 'Vacaciones Anuales',    route: '/matrices-admin/vacaciones'       },
            { label: 'Planilla Aportes',      route: '/matrices-admin/planilla-aportes' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/document-text.svg',
          label: 'Programacion Anual',
          route: '/capacitaciones-admin/programacion-anual',
        },
        {
          icon: 'assets/icons/heroicons/outline/view-grid.svg',
          label: 'Gestión de Cargos',
          route: '/catalogos-admin/gestionar-cargos',
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Estadísticas',
          route: '/estadisticas-admin/dashboard',
        },
      ],
    },

    {
      group: 'Gerente',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/user-circle.svg',
          label: 'Personal',
          route: '/personal-gerente',
          children: [
            { label: 'Listado personal', route: '/personal-gerente/listado-personal-gerente' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Asistencia',
          route: '/asistencia-gerente',
          children: [
            { label: 'Permisos', route: '/asistencia-gerente/solicitud-permisos-gerente' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/chart-pie.svg',
          label: 'Estadisticas',
          route: '/estadisticas-gerente',
          children: [
            { label: 'Dashboard', route: '/estadisticas-gerente/dashboard' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/asist.svg',
          label: 'Reportes',
          route: '/reportes-gerente',
          children: [
            { label: 'Reporte de Marcaciones', route: '/reportes-gerente/marcaciones' },
            { label: 'Reporte Proximas Evaluaciones', route: '/reportes-gerente/evaluaciones' },
            { label: 'Reporte Liberaciones QHSE', route: '/reportes-gerente/liberaciones' },
            { label: 'Reporte Vacunacion', route: '/reportes-gerente/vacunas' },
            { label: 'Reporte de Alimentacion', route: '/reportes-gerente/alimentacion' },
            { label: 'Personal en Riesgo', route: '/reportes-gerente/listado-riesgo' },
          ],
        },
      ],
    },

    {
      group: 'QHSE TTHH',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/user-circle.svg',
          label: 'Personal',
          route: '/personal-hse',
          children: [
            { label: 'Listado personal', route: '/personal-hse/listado-personal-hse' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/document-text.svg',
          label: 'Documentos',
          route: '/documentos-hse',
          children: [
            { label: 'Manuales de Usuario', route: '/documentos-hse/manuales-usuario' },
            { label: 'Documentos de Empresa', route: '/documentos-hse/documentos-empresa' },
          ],
        },
        {
          icon: 'assets/icons/heroicons/outline/asist.svg',
          label: 'Reportes',
          route: '/reportes-hse',
          children: [
            { label: 'Reporte Proximas Evaluaciones', route: '/reportes-hse/evaluaciones' },
            { label: 'Reporte Liberaciones QHSE', route: '/reportes-hse/liberaciones' },
            { label: 'Reporte Vacunacion', route: '/reportes-hse/vacunas' },
          ],
        },
      ],
    },

    {
      group: 'Colaborador de Cocina',
      separator: false,
      items: [
        {
          icon: 'assets/icons/heroicons/outline/asist.svg',
          label: 'Reportes',
          route: '/reportes-cocina',
          children: [
            { label: 'Reporte de Alimentacion', route: '/reportes-cocina/alimentacion' },
          ],
        },
      ],
    },

  ];
}
