
"use strict";

/*
 * Módulo: Gestión de carreras
 * Consulta, búsqueda y asignación de directores
 * Proyecto Integrador - Grupo 5
 */

const ListadoCarreras = {

    carreras: [],

    escuelas: [],

    usuarios: [],

    carreraSeleccionada: null,

    modalDirector: null,

    // Leer información almacenada.
    // Normalizar textos para facilitar las búsquedas.
    normalizarTexto(valor) {

        return String(valor ?? "")
            .trim()
            .toLocaleLowerCase("es")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    },

    // Mostrar notificaciones.
    mostrarMensaje(texto, tipo = "info") {

        const mensaje = document.getElementById(
            "mensaje-carreras"
        );

        mensaje.className = `alert alert-${tipo}`;

        mensaje.textContent = texto;

        mensaje.hidden = false;
    },

    // Limpiar notificaciones.
    limpiarMensaje() {

        const mensaje = document.getElementById(
            "mensaje-carreras"
        );

        mensaje.textContent = "";

        mensaje.hidden = true;
    },

    // Cargar los datos de los módulos relacionados.
    async cargarDatos() {
        [this.carreras, this.escuelas, this.usuarios] = await Promise.all([
            Api.obtener("/carreras"), Api.obtener("/escuelas"), Api.obtener("/usuarios/directores")
        ]);
    },

    // Cargar las escuelas disponibles para el filtro.
    cargarFiltroEscuelas() {

        const filtro = document.getElementById(
            "filtrar-escuela"
        );

        const opcionInicial = document.createElement(
            "option"
        );

        opcionInicial.value = "";

        opcionInicial.textContent = I18n.t("Todas las escuelas");

        filtro.replaceChildren(opcionInicial);

        const escuelasOrdenadas = [...this.escuelas]
            .sort((a, b) =>

                String(a.nombre).localeCompare(
                    String(b.nombre),
                    "es"
                )

            );

        escuelasOrdenadas.forEach(escuela => {

            const opcion = document.createElement(
                "option"
            );

            opcion.value = String(escuela.codigo);

            opcion.textContent = escuela.nombre;

            filtro.append(opcion);
        });
    },

    // Mostrar una fila informativa.
    mostrarFilaVacia(texto) {

        const tabla = document.getElementById(
            "tabla-carreras"
        );

        const fila = tabla.insertRow();

        const celda = fila.insertCell();

        celda.colSpan = 6;

        celda.className =
            "text-center text-secondary py-4";

        celda.textContent = texto;
    },

    // Actualizar el contador.
    actualizarTotal(coincidencias, filtrando) {

        const contador = document.getElementById(
            "total-carreras"
        );

        contador.textContent = filtrando

            ? I18n.t("Mostrando {0} de {1} carreras registradas.", coincidencias, this.carreras.length)

            : I18n.t("Total de carreras registradas: {0}", this.carreras.length);
    },

    // Crear una fila de la tabla.
    crearFila(carrera) {

        const tabla = document.getElementById(
            "tabla-carreras"
        );

        const fila = tabla.insertRow();

        const escuela = this.escuelas.find(item =>

            String(item.codigo) ===
            String(carrera.escuelaCodigo)

        );

        const director = this.usuarios.find(usuario =>

            String(usuario.id) ===
            String(carrera.directorId)

        );

        const campos = [

            carrera.codigo,

            carrera.nombre,

            escuela?.nombre || I18n.t("Escuela no disponible"),

            director?.nombre || carrera.director || I18n.t("Director no disponible")

        ];

        campos.forEach(valor => {

            const celda = fila.insertCell();

            celda.textContent =
                valor || I18n.t("No disponible");

        });

        const indicador = EstadoCurricular.indicador(carrera);
        fila.insertCell().append(indicador);

        // Contenedor de acciones.
        const celdaAcciones = fila.insertCell();
        if (!this.esAdmin) return;

        const acciones = document.createElement("div");

        acciones.className =
            "acciones-tabla d-flex flex-wrap flex-lg-nowrap align-items-center gap-1";

        // Acción para modificar la carrera.
        const modificar = document.createElement("a");

       modificar.className =
    "btn btn-secondary btn-sm";

        modificar.textContent = I18n.t("Modificar");

        modificar.href =
            "formulario.html?codigo=" +
            encodeURIComponent(carrera.codigo);

        modificar.setAttribute(

            "aria-label",

            I18n.t("Modificar carrera {0}", carrera.nombre)

        );

        // Acción para cambiar director.
        const cambiarDirector =
            document.createElement("button");

        cambiarDirector.type = "button";
        cambiarDirector.dataset.carreraDirector = carrera.codigo;

        cambiarDirector.className =
    "btn btn-secondary btn-sm";

        cambiarDirector.textContent =
            I18n.t("Cambiar director");

        cambiarDirector.setAttribute(

            "aria-label",

            I18n.t("Cambiar director de {0}", carrera.nombre)

        );

        cambiarDirector.addEventListener("click", () => {

            this.abrirModalDirector(carrera);

        });

        acciones.append(
            modificar,
            cambiarDirector
        );

        const impedimento = !escuela || escuela.activo === false
            ? I18n.t("Active la escuela asociada antes de activar esta carrera.")
            : "";
        acciones.append(EstadoCurricular.botonCambiarEstado("carreras", carrera, indicador, impedimento));
        celdaAcciones.append(acciones);
    },

    // Aplicar búsqueda y filtro simultáneamente.
    renderizar() {

        const tabla = document.getElementById(
            "tabla-carreras"
        );

        const buscador = document.getElementById(
            "buscar-carrera"
        );

        const filtro = document.getElementById(
            "filtrar-escuela"
        );

        const texto = this.normalizarTexto(
            buscador.value
        );

        const escuelaSeleccionada = filtro.value;

        const filtrando =

            texto !== "" ||

            escuelaSeleccionada !== "";

        tabla.replaceChildren();

        this.limpiarMensaje();

        const coincidencias = this.carreras.filter(carrera => {

            const coincideBusqueda =

                this.normalizarTexto(carrera.codigo)
                    .includes(texto) ||

                this.normalizarTexto(carrera.nombre)
                    .includes(texto);

            const coincideEscuela =

                escuelaSeleccionada === "" ||

                String(carrera.escuelaCodigo) ===
                escuelaSeleccionada;

            return coincideBusqueda && coincideEscuela;

        });

        this.actualizarTotal(

            coincidencias.length,

            filtrando

        );

        if (this.carreras.length === 0) {

            this.mostrarFilaVacia(
                I18n.t("No hay carreras registradas.")
            );

            return;
        }

        if (coincidencias.length === 0) {

            this.mostrarMensaje(

                I18n.t("No se encontraron carreras con los criterios seleccionados."),

                "info"

            );

            this.mostrarFilaVacia(
                I18n.t("No hay resultados para mostrar.")
            );

            return;
        }

        coincidencias.forEach(carrera => {

            this.crearFila(carrera);

        });
    },

    // Limpiar errores del modal.
    limpiarErrorDirector() {

        const selector = document.getElementById(
            "nuevoDirectorCarrera"
        );

        const error = document.getElementById(
            "errorNuevoDirector"
        );

        const mensaje = document.getElementById(
            "mensajeModalDirector"
        );

        selector.classList.remove("is-invalid");

        selector.removeAttribute("aria-invalid");

        error.textContent = "";

        mensaje.textContent = "";

        mensaje.hidden = true;
    },

    // Mostrar un error dentro del modal.
    mostrarErrorModal(texto) {

        const mensaje = document.getElementById(
            "mensajeModalDirector"
        );

        mensaje.textContent = texto;

        mensaje.hidden = false;
    },

    // Abrir el modal para cambiar director.
    abrirModalDirector(carrera) {
        if (this.guardandoDirector) return;

        this.carreraSeleccionada = carrera.codigo;

        this.limpiarErrorDirector();

        const selector = document.getElementById(
            "nuevoDirectorCarrera"
        );

        const nombreCarrera = document.getElementById(
            "nombreCarreraDirector"
        );

        const botonGuardar = document.getElementById(
            "guardarNuevoDirector"
        );

        nombreCarrera.textContent =
            "Carrera: " + carrera.nombre +
            " (" + carrera.codigo + ")";

        botonGuardar.disabled = false;

        const opcionInicial = document.createElement(
            "option"
        );

        opcionInicial.value = "";

        opcionInicial.textContent =
            I18n.t("Seleccione un director");

        selector.replaceChildren(opcionInicial);

        try {

            const directores = this.usuarios
                .filter(usuario =>

                    usuario.rol === "dir" && usuario.activo !== false

                );

            directores.sort((a, b) =>

                String(a.nombre).localeCompare(
                    String(b.nombre),
                    "es"
                )

            );

            directores.forEach(usuario => {

                const opcion = document.createElement(
                    "option"
                );

                opcion.value = String(usuario.id);

                opcion.textContent =

                    usuario.nombre +

                    (directores.some(otro => otro.id !== usuario.id && otro.nombre === usuario.nombre)
                        ? ` (${usuario.id})` : "");

                selector.append(opcion);
            });

            const directorActual =
                String(carrera.directorId ?? "");

            const existeDirector = directores.some(usuario =>

                String(usuario.id) === directorActual

            );

            selector.value = existeDirector

                ? directorActual

                : "";

            if (directores.length === 0) {

                this.mostrarErrorModal(

                    I18n.t("No hay usuarios disponibles con rol de director.")

                );

                botonGuardar.disabled = true;
            }

        } catch (error) {

            console.error(
                "Error al cargar directores:",
                error
            );

            this.mostrarErrorModal(

                I18n.t("No fue posible cargar los directores disponibles.")

            );

            botonGuardar.disabled = true;
        }

        this.modalDirector.show();
    },

    // Guardar el nuevo director.
    async guardarDirector(evento) {

        evento.preventDefault();

        this.limpiarErrorDirector();

        const selector = document.getElementById(
            "nuevoDirectorCarrera"
        );

        const error = document.getElementById(
            "errorNuevoDirector"
        );

        const botonGuardar = document.getElementById(
            "guardarNuevoDirector"
        );

        if (this.guardandoDirector || botonGuardar.disabled) return;
        const directorId = selector.value;

        try {

            const usuarios = this.usuarios;

            const directorValido = usuarios.some(usuario =>

                String(usuario.id) === directorId &&

                usuario.rol === "dir" && usuario.activo !== false

            );

            if (!directorId || !directorValido) {

                selector.classList.add("is-invalid");

                selector.setAttribute(
                    "aria-invalid",
                    "true"
                );

                error.textContent =
                    I18n.t("Seleccione un director válido.");

                selector.focus();

                return;
            }

            const codigo = this.carreraSeleccionada;
            this.guardandoDirector = true;
            botonGuardar.disabled = true;
            const actualizada = await Api.actualizar("/carreras/" + encodeURIComponent(codigo), { directorId });
            this.carreras = this.carreras.map(carrera => carrera.codigo === codigo ? actualizada : carrera);

            this.modalDirector.hide();

            this.renderizar();

            this.mostrarMensaje(

                I18n.t("Director de carrera actualizado correctamente."),

                "success"

            );

        } catch (error) {

            console.error(
                "Error al cambiar director:",
                error
            );

            this.mostrarErrorModal(

                error.errores?.directorId || error.message

            );

        } finally {
            this.guardandoDirector = false;
            botonGuardar.disabled = false;
        }
    },

    // Inicializar el listado.
    async iniciar() {
        const sesion = await Autenticacion.listo;
        if (!sesion) return;
        this.esAdmin = sesion.rol === "admin";
        document.querySelector('a[href="formulario.html"]')?.toggleAttribute("hidden", !this.esAdmin);


        const tabla = document.getElementById(
            "tabla-carreras"
        );

        if (!tabla) return;

        const buscador = document.getElementById(
            "buscar-carrera"
        );

        const filtro = document.getElementById(
            "filtrar-escuela"
        );

        const formularioDirector = document.getElementById(
            "formCambiarDirector"
        );

        const selectorDirector = document.getElementById(
            "nuevoDirectorCarrera"
        );

        const elementoModal = document.getElementById(
            "modalCambiarDirector"
        );

        try {

            this.modalDirector = new bootstrap.Modal(
                elementoModal
            );

            await this.cargarDatos();

            this.cargarFiltroEscuelas();

            this.renderizar();

        } catch (error) {

            console.error(
                "Error al cargar carreras:",
                error
            );

            this.mostrarMensaje(

                error.message,

                "danger"

            );

            this.mostrarFilaVacia(
                I18n.t("Información no disponible.")
            );

            document.getElementById(
                "total-carreras"
            ).textContent = I18n.t("Total no disponible.");

            buscador.disabled = true;

            filtro.disabled = true;

            return;
        }

        // Búsqueda en tiempo real.
        buscador.addEventListener("input", () => {

            this.renderizar();

        });

        // Filtro por escuela.
        filtro.addEventListener("change", () => {

            this.renderizar();

        });

        // Guardar cambios de director.
        formularioDirector.addEventListener("submit", evento => {

            this.guardarDirector(evento);

        });

        // Limpiar errores al seleccionar un director.
        selectorDirector.addEventListener("change", () => {

            this.limpiarErrorDirector();

        });

        elementoModal.addEventListener("shown.bs.modal", () => {
            selectorDirector.focus();
        });

        // Recuperar el botón incluso si el listado se volvió a renderizar.
        elementoModal.addEventListener("hidden.bs.modal", () => {
            const codigo = this.carreraSeleccionada;
            this.carreraSeleccionada = null;
            this.limpiarErrorDirector();
            formularioDirector.reset();
            document.querySelector(`[data-carrera-director="${CSS.escape(codigo)}"]`)?.focus();
        });
    }
};

document.addEventListener("DOMContentLoaded", () => {

    ListadoCarreras.iniciar();

});
