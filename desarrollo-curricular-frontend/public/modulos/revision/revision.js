/*
 * revision.js
 * revision de cursos: listado de pendientes y pantalla para aprobar o devolver
 * los datos viven en la API (requiere api.js)
 */

const Revision = {
    RUTA_LISTADO: 'pendientes.html',

    ESTADO_EN_REVISION: 'Pendiente de revisión',
    ESTADO_APROBADO: 'aprobado',
    ESTADO_DEVUELTO: 'devuelto',

    // cursos que esperan revision: { code, name, school }
    async obtenerPendientes() {
        return Api.obtener('/cursos/pendientes');
    },

    // devuelve null si el curso no existe
    async buscarCurso(codigo) {
        try {
            return await Api.obtener(`/cursos/${encodeURIComponent(codigo)}`);
        } catch (error) {
            if (error.estado === 404) return null;
            throw error;
        }
    },

    async aprobar(codigo, observaciones) {
        return Api.actualizar(`/cursos/${encodeURIComponent(codigo)}/aprobar`, { observaciones });
    },

    async devolver(codigo, observaciones) {
        return Api.actualizar(`/cursos/${encodeURIComponent(codigo)}/devolver`, { observaciones });
    },

    esPendiente(curso) {
        return curso.status === this.ESTADO_EN_REVISION;
    }
};

const RevisionListado = (function () {
    'use strict';

    const REGISTROS_POR_PAGINA = 10;

    let paginaActual = 1;
    let pendientes = [];

    let contador = null;
    let cuerpoTabla = null;
    let mensajeVacio = null;
    let botonAnterior = null;
    let botonSiguiente = null;
    let indicadorPagina = null;

    function compararPorCodigo(a, b) {
        return String(a.code).localeCompare(String(b.code), 'es', {
            numeric: true,
            sensitivity: 'base'
        });
    }

    // pide los pendientes a la API una sola vez; la paginacion trabaja sobre esta copia
    async function cargarPendientes() {
        try {
            pendientes = (await Revision.obtenerPendientes()).sort(compararPorCodigo);
        } catch (error) {
            pendientes = [];
            Notificacion.mostrar('error', error.message);
        }
    }

    function crearCelda(texto) {
        const celda = document.createElement('td');
        celda.textContent = texto || '—';
        return celda;
    }

    function crearFila(curso) {
        const fila = document.createElement('tr');

        fila.appendChild(crearCelda(String(curso.code)));
        fila.appendChild(crearCelda(curso.name));
        fila.appendChild(crearCelda(curso.school));

        const celdaAcciones = document.createElement('td');
        celdaAcciones.className = 'text-center text-nowrap';

        const botonRevisar = document.createElement('button');
        botonRevisar.type = 'button';
        botonRevisar.className = 'btn btn-secondary btn-sm';
        botonRevisar.textContent = 'Revisar';
        botonRevisar.setAttribute('aria-label', `Revisar ${curso.name || curso.code}`);

        botonRevisar.addEventListener('click', () => {
            Enrutador.irA(`revision.html?codigo=${encodeURIComponent(curso.code)}`);
        });

        celdaAcciones.appendChild(botonRevisar);
        fila.appendChild(celdaAcciones);

        return fila;
    }

    function textoContador(total, inicio, cantidadEnPagina) {
        if (total === 0) return '0 cursos pendientes';

        const primero = inicio + 1;
        const ultimo = inicio + cantidadEnPagina;
        const rango = primero === ultimo ? `${primero}` : `${primero}–${ultimo}`;

        return `Mostrando ${rango} de ${total} ${total === 1 ? 'curso pendiente' : 'cursos pendientes'}`;
    }

    function renderizar() {
        const totalPaginas = Math.max(1, Math.ceil(pendientes.length / REGISTROS_POR_PAGINA));
        paginaActual = Math.min(paginaActual, totalPaginas);

        const inicio = (paginaActual - 1) * REGISTROS_POR_PAGINA;
        const pagina = pendientes.slice(inicio, inicio + REGISTROS_POR_PAGINA);

        cuerpoTabla.replaceChildren();
        pagina.forEach((curso) => cuerpoTabla.appendChild(crearFila(curso)));

        contador.textContent = textoContador(pendientes.length, inicio, pagina.length);

        mensajeVacio.hidden = pendientes.length > 0;
        mensajeVacio.textContent = 'No hay cursos pendientes de revisión.';

        indicadorPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
        botonAnterior.disabled = paginaActual <= 1;
        botonSiguiente.disabled = paginaActual >= totalPaginas;
    }

    function mostrarAvisoResultado() {
        const url = new URL(window.location.href);

        const mensajes = {
            aprobado: 'Curso aprobado correctamente.',
            devuelto: 'Curso devuelto con observaciones.'
        };

        const mensaje = mensajes[url.searchParams.get('resultado')];
        if (!mensaje) return;

        Notificacion.mostrar('exito', mensaje);

        url.searchParams.delete('resultado');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    function registrarEventos() {
        botonAnterior.addEventListener('click', () => {
            paginaActual -= 1;
            renderizar();
        });

        botonSiguiente.addEventListener('click', () => {
            paginaActual += 1;
            renderizar();
        });
    }

    async function iniciar() {
        cuerpoTabla = document.getElementById('revision-cuerpo');
        if (!cuerpoTabla) return;

        contador = document.getElementById('revision-contador');
        mensajeVacio = document.getElementById('revision-vacio');
        botonAnterior = document.getElementById('revision-anterior');
        botonSiguiente = document.getElementById('revision-siguiente');
        indicadorPagina = document.getElementById('revision-pagina');

        registrarEventos();
        await cargarPendientes();
        renderizar();
        mostrarAvisoResultado();
    }

    return { iniciar };
})();

const RevisionCurso = (function () {
    'use strict';

    let codigoCurso = null;
    let curso = null;

    let mensaje = null;
    let contenido = null;
    let seccionResultado = null;
    let accionesRevision = null;
    let enlaceCancelar = null;
    let campoObservaciones = null;
    let botonAprobar = null;
    let botonDevolver = null;

    function valorMostrado(valor) {
        if (valor === null || valor === undefined || valor === '') {
            return 'No registrado';
        }

        if (Array.isArray(valor)) {
            return valor.length ? valor.join(', ') : 'No registrado';
        }

        return String(valor);
    }

    function formatearFecha(valor) {
        const fecha = new Date(valor);
        if (Number.isNaN(fecha.getTime())) return valor;
        return fecha.toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' });
    }

    function asignar(id, valor) {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = valorMostrado(valor);
    }

    function mostrarMensaje(tipo, texto) {
        mensaje.className = `alert alert-${tipo}`;
        mensaje.textContent = texto;
    }

    function mostrarEstado() {
        const elemento = document.getElementById('estado');
        if (!elemento) return;

        let clase = 'text-bg-secondary';
        if (curso.status === Revision.ESTADO_EN_REVISION) clase = 'text-bg-warning';
        if (curso.status === Revision.ESTADO_APROBADO) clase = 'text-bg-success';
        if (curso.status === Revision.ESTADO_DEVUELTO) clase = 'text-bg-danger';

        const insignia = document.createElement('span');
        insignia.className = `badge ${clase}`;
        insignia.textContent = valorMostrado(curso.status);
        elemento.replaceChildren(insignia);
    }

    function mostrarCurso() {
        asignar('codigo', curso.code);
        asignar('nombre', curso.name);
        asignar('nombrePower', curso.powerName);
        asignar('escuela', curso.school);
        asignar('carrera', curso.career);
        mostrarEstado();
        asignar('fechaModificacion', formatearFecha(curso.updatedAt));

        asignar('modalidad', curso.modality);
        asignar('creditos', curso.credits);
        asignar('horasClase', curso.classHours);
        asignar('horasExtraclase', curso.extraHours);
        asignar('totalHoras', curso.totalHours);
        asignar('requisitosIndispensables', curso.requirements);
        asignar('requisitosDeseables', curso.desirable);

        asignar('ecommerce', curso.ecommerce);
        asignar('fechaApertura', curso.openingDate);
        asignar('moneda', curso.currency);
        asignar('programa', curso.program);

        asignar('descripcionCorta', curso.shortDescription);
        asignar('descripcionCompleta', curso.longDescription);

        asignar('capacidades', curso.capabilities);
        asignar('certificacion', curso.certification);
        asignar('certificador', curso.certifier);
        asignar('competencias', curso.competencies);
        asignar('complejidad', curso.complexity);
        asignar('perfilEntrada', curso.entryProfile);
        asignar('perfilSalida', curso.exitProfile);
        asignar('palabrasClave', curso.keywords);
        asignar('metaDescripcion', curso.metaDescription);
        asignar('metadata', curso.metadata);
        asignar('sfia', curso.sfia);
        asignar('tematica', curso.topic);
    }

    function mostrarSoloLectura() {
        seccionResultado.hidden = true;
        accionesRevision.hidden = true;
        enlaceCancelar.textContent = 'Volver';

        let texto = 'Este curso no está pendiente de revisión.';
        if (curso.status === Revision.ESTADO_APROBADO) {
            texto = 'Este curso ya fue aprobado.';
        } else if (curso.status === Revision.ESTADO_DEVUELTO) {
            texto = 'Este curso fue devuelto y está a la espera de correcciones.';
        }
        mostrarMensaje('info', texto);
    }

    function deshabilitarAcciones(deshabilitar) {
        botonAprobar.disabled = deshabilitar;
        botonDevolver.disabled = deshabilitar;
    }

    // llamada: funcion que recibe las observaciones y llama a la API
    async function guardarResultado(llamada, resultado) {
        deshabilitarAcciones(true);

        try {
            await llamada(campoObservaciones.value.trim());
        } catch (error) {
            deshabilitarAcciones(false);

            if (error.estado === 400) {
                // la API rechazo las observaciones (obligatorias o demasiado largas)
                Notificacion.mostrarErrorCampo(campoObservaciones, error.message);
                campoObservaciones.focus();
            } else {
                Notificacion.mostrar('error', error.message);
            }
            return;
        }

        Enrutador.irA(`${Revision.RUTA_LISTADO}?resultado=${resultado}`);
    }

    async function aprobar() {
        Notificacion.limpiarErrorCampo(campoObservaciones);

        const confirmado = await Modal.confirmar({
            titulo: 'Aprobar curso',
            mensaje: `¿Desea aprobar el curso "${curso.name || curso.code}"?`,
            textoConfirmar: 'Aprobar'
        });
        if (!confirmado) return;

        await guardarResultado(
            (observaciones) => Revision.aprobar(codigoCurso, observaciones),
            'aprobado'
        );
    }

    async function devolver() {
        if (Validadores.estaVacio(campoObservaciones.value)) {
            Notificacion.mostrarErrorCampo(
                campoObservaciones,
                'Las observaciones son obligatorias para devolver el curso.'
            );

            campoObservaciones.focus();
            return;
        }

        const confirmado = await Modal.confirmar({
            titulo: 'Devolver curso',
            mensaje: `¿Desea devolver el curso "${curso.name || curso.code}" con las observaciones escritas?`,
            textoConfirmar: 'Devolver'
        });
        if (!confirmado) return;

        await guardarResultado(
            (observaciones) => Revision.devolver(codigoCurso, observaciones),
            'devuelto'
        );
    }

    async function iniciar() {
        contenido = document.getElementById('revision-contenido');
        if (!contenido) return;

        mensaje = document.getElementById('mensaje');
        seccionResultado = document.getElementById('revision-resultado');
        accionesRevision = document.getElementById('revision-acciones');
        enlaceCancelar = document.getElementById('cancelar');
        campoObservaciones = document.getElementById('observaciones');
        botonAprobar = document.getElementById('aprobar');
        botonDevolver = document.getElementById('devolver');

        codigoCurso = Enrutador.obtenerParametro('codigo');

        try {
            curso = codigoCurso ? await Revision.buscarCurso(codigoCurso) : null;
        } catch (error) {
            mostrarMensaje('danger', error.message);
            contenido.hidden = true;
            return;
        }

        if (!curso) {
            mostrarMensaje('danger', 'No se encontró el curso. Puede que no exista o que el enlace sea incorrecto.');
            contenido.hidden = true;
            return;
        }

        mostrarCurso();

        if (!Revision.esPendiente(curso)) {
            mostrarSoloLectura();
            return;
        }

        botonAprobar.addEventListener('click', aprobar);
        botonDevolver.addEventListener('click', devolver);

        campoObservaciones.addEventListener('input', () => {
            Notificacion.limpiarErrorCampo(campoObservaciones);
        });
    }

    return { iniciar };
})();

document.addEventListener('DOMContentLoaded', () => {
    if (
        typeof Api !== 'undefined' &&
        typeof Enrutador !== 'undefined' &&
        typeof Validadores !== 'undefined' &&
        typeof Notificacion !== 'undefined' &&
        typeof Modal !== 'undefined' &&
        typeof Autenticacion !== 'undefined'
    ) {
        RevisionListado.iniciar();
        RevisionCurso.iniciar();
    } else {
        console.error('Faltan dependencias');
    }
});