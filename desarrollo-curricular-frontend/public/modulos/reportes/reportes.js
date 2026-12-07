/*
 * reportes.js
 * reporte de cursos revisados (aprobados y devueltos)
 * requiere api.js, csv.js y notificacion.js
 */
const ReporteCursos = (function () {
  'use strict';

  const TEXTO_ESTADO = { aprobado: 'Aprobado', devuelto: 'Devuelto' };
  const CLASE_ESTADO = { aprobado: 'text-bg-success', devuelto: 'text-bg-danger' };

  let cursos = [];

  let mensaje = null;
  let contenido = null;
  let cuerpoTabla = null;
  let mensajeVacio = null;
  let contador = null;
  let botonLimpiar = null;
  let botonExportar = null;
  const campos = {};
  const resumenes = {};
  const barras = {};

  function formatearFecha(valor) {
    const fecha = new Date(valor);
    if (!valor || Number.isNaN(fecha.getTime())) return '—';
    return fecha.toLocaleDateString('es-CR', { dateStyle: 'medium' });
  }

  // AAAA-MM-DD en hora local, para el csv
  function fechaParaCsv(valor) {
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? '' : fecha.toLocaleDateString('sv-SE');
  }

  function coincide(curso) {
    if (campos.estado.value !== 'todos' && curso.status !== campos.estado.value) return false;
    if (campos.escuela.value !== 'todas' && curso.school !== campos.escuela.value) return false;

    const fecha = new Date(curso.fechaRevision).getTime();
    if (campos.desde.value && !(fecha >= new Date(`${campos.desde.value}T00:00:00`).getTime())) return false;
    if (campos.hasta.value && !(fecha <= new Date(`${campos.hasta.value}T23:59:59.999`).getTime())) return false;
    return true;
  }

  // lo que muestra la tabla: filtrado y de la revision mas reciente a la mas antigua
  function obtenerFiltrados() {
    return cursos
      .filter(coincide)
      .sort((a, b) => new Date(b.fechaRevision) - new Date(a.fechaRevision));
  }

  function pintarResumen(resumen) {
    resumenes.aprobados.textContent = resumen.aprobados;
    resumenes.devueltos.textContent = resumen.devueltos;
    resumenes.pendientes.textContent = resumen.pendientes;

    const total = resumen.aprobados + resumen.devueltos + resumen.pendientes;
    const porcentaje = (cantidad) => (total === 0 ? 0 : (cantidad / total) * 100);
    barras.aprobados.style.width = `${porcentaje(resumen.aprobados)}%`;
    barras.devueltos.style.width = `${porcentaje(resumen.devueltos)}%`;
    barras.pendientes.style.width = `${porcentaje(resumen.pendientes)}%`;
  }

  function poblarEscuelas() {
    const escuelas = [...new Set(cursos.map((curso) => curso.school).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'es'));

    escuelas.forEach((escuela) => {
      const opcion = document.createElement('option');
      opcion.value = escuela;
      opcion.textContent = escuela;
      campos.escuela.appendChild(opcion);
    });
  }

  function crearCelda(texto) {
    const celda = document.createElement('td');
    celda.textContent = texto || '—';
    return celda;
  }

  function crearFila(curso) {
    const fila = document.createElement('tr');

    fila.appendChild(crearCelda(curso.code));
    fila.appendChild(crearCelda(curso.name));
    fila.appendChild(crearCelda(curso.school));

    const celdaEstado = document.createElement('td');
    const insignia = document.createElement('span');
    insignia.className = `badge ${CLASE_ESTADO[curso.status] || 'text-bg-secondary'}`;
    insignia.textContent = TEXTO_ESTADO[curso.status] || curso.status;
    celdaEstado.appendChild(insignia);
    fila.appendChild(celdaEstado);

    fila.appendChild(crearCelda(formatearFecha(curso.fechaRevision)));
    fila.appendChild(crearCelda(curso.revisadoPor));

    const celdaObservaciones = document.createElement('td');
    const observaciones = document.createElement('span');
    observaciones.className = 'celda-observaciones d-inline-block text-truncate align-middle';
    observaciones.textContent = curso.observaciones || '—';
    if (curso.observaciones) observaciones.title = curso.observaciones;
    celdaObservaciones.appendChild(observaciones);
    fila.appendChild(celdaObservaciones);

    const celdaAcciones = document.createElement('td');
    celdaAcciones.className = 'text-center text-nowrap';

    const botonVer = document.createElement('button');
    botonVer.type = 'button';
    botonVer.className = 'btn btn-secondary btn-sm';
    botonVer.textContent = 'Ver';
    botonVer.setAttribute('aria-label', `Ver ${curso.name || curso.code}`);
    botonVer.addEventListener('click', () => {
      Enrutador.irA(`../revision/revision.html?codigo=${encodeURIComponent(curso.code)}`);
    });

    celdaAcciones.appendChild(botonVer);
    fila.appendChild(celdaAcciones);

    return fila;
  }

  function renderizar() {
    const filtrados = obtenerFiltrados();

    cuerpoTabla.replaceChildren();
    filtrados.forEach((curso) => cuerpoTabla.appendChild(crearFila(curso)));

    contador.textContent = `${filtrados.length} ${filtrados.length === 1 ? 'curso' : 'cursos'}`;
    botonExportar.disabled = filtrados.length === 0;

    mensajeVacio.hidden = filtrados.length > 0;
    mensajeVacio.textContent = cursos.length === 0
      ? 'Aún no hay cursos revisados.'
      : 'No hay cursos que coincidan con los filtros.';
  }

  function limpiarFiltros() {
    campos.estado.value = 'todos';
    campos.escuela.value = 'todas';
    campos.desde.value = '';
    campos.hasta.value = '';
    renderizar();
  }

  function exportarCsv() {
    const filtrados = obtenerFiltrados();
    if (filtrados.length === 0) return;

    const encabezados = ['codigo', 'nombre', 'escuela', 'carrera', 'estado', 'fecha de revision', 'revisado por', 'observaciones'];
    const filas = filtrados.map((curso) => [
      curso.code,
      curso.name,
      curso.school,
      curso.career,
      TEXTO_ESTADO[curso.status] || curso.status,
      fechaParaCsv(curso.fechaRevision),
      curso.revisadoPor,
      curso.observaciones
    ]);

    Csv.descargar(Csv.generar([encabezados, ...filas], ';'), `cursos-revisados-${Csv.fechaDeHoy()}.csv`);
    Notificacion.mostrar('exito', `Se exportaron ${filtrados.length} ${filtrados.length === 1 ? 'curso' : 'cursos'}.`);
  }

  async function iniciar() {
    contenido = document.getElementById('reporte-contenido');
    if (!contenido) return;

    mensaje = document.getElementById('reporte-mensaje');
    cuerpoTabla = document.getElementById('reporte-cuerpo');
    mensajeVacio = document.getElementById('reporte-vacio');
    contador = document.getElementById('reporte-contador');
    botonLimpiar = document.getElementById('reporte-limpiar');
    botonExportar = document.getElementById('reporte-exportar');
    campos.estado = document.getElementById('reporte-estado');
    campos.escuela = document.getElementById('reporte-escuela');
    campos.desde = document.getElementById('reporte-desde');
    campos.hasta = document.getElementById('reporte-hasta');
    ['aprobados', 'devueltos', 'pendientes'].forEach((nombre) => {
      resumenes[nombre] = document.getElementById(`reporte-${nombre}`);
      barras[nombre] = document.getElementById(`reporte-barra-${nombre}`);
    });

    let datos;
    try {
      datos = await Api.obtener('/reportes/cursos');
    } catch (error) {
      mensaje.className = 'alert alert-danger';
      mensaje.textContent = error.message;
      contenido.hidden = true;
      return;
    }

    cursos = datos.cursos;
    pintarResumen(datos.resumen);
    poblarEscuelas();

    Object.values(campos).forEach((campo) => campo.addEventListener('change', renderizar));
    document.getElementById('reporte-formulario').addEventListener('submit', (evento) => evento.preventDefault());
    botonLimpiar.addEventListener('click', limpiarFiltros);
    botonExportar.addEventListener('click', exportarCsv);

    renderizar();
  }

  return { iniciar };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (
    typeof Api !== 'undefined' &&
    typeof Csv !== 'undefined' &&
    typeof Enrutador !== 'undefined' &&
    typeof Notificacion !== 'undefined' &&
    typeof Autenticacion !== 'undefined'
  ) {
    ReporteCursos.iniciar();
  } else {
    console.error('Faltan dependencias del reporte.');
  }
});