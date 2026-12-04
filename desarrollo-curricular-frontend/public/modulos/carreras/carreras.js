
"use strict";

/*
 * Módulo: Gestión de carreras
 * Registro y modificación de carreras
 * Proyecto Integrador - Grupo 5
 */

const Carreras = {

    // Normalizar el código de carrera.
    normalizarCodigo(codigo) {

        return String(codigo || "")
            .trim()
            .toUpperCase();
    },

    // Obtener usuarios con rol de director.
    obtenerDirectores() {

        return this.directores.filter(usuario => usuario.activo !== false);
    },

    // Agregar opciones a un selector.
    opciones(select, items, valor, texto) {

        items.forEach(item => {

            const opcion = document.createElement("option");

            opcion.value = String(valor(item));

            opcion.textContent = texto(item);

            select.append(opcion);
        });
    },

    // Mostrar notificaciones de Bootstrap.
    mostrarMensaje(texto, tipo = "danger") {

        const mensaje = document.getElementById(
            "mensaje-carrera"
        );

        if (!mensaje) return;

        mensaje.className = `alert alert-${tipo} mt-3`;

        mensaje.textContent = texto;

        mensaje.hidden = false;

        mensaje.setAttribute(
            "role",
            tipo === "danger" ? "alert" : "status"
        );
    },

    // Limpiar notificaciones.
    limpiarMensaje() {

        const mensaje = document.getElementById(
            "mensaje-carrera"
        );

        if (!mensaje) return;

        mensaje.textContent = "";

        mensaje.hidden = true;
    },

    // Mostrar errores individuales.
    mostrarError(campo, texto) {

        campo.input.classList.add("is-invalid");

        campo.input.setAttribute(
            "aria-invalid",
            "true"
        );

        campo.error.textContent = texto;
    },

    // Limpiar errores individuales.
    limpiarError(campo) {

        campo.input.classList.remove("is-invalid");

        campo.input.removeAttribute("aria-invalid");

        campo.error.textContent = "";
    },

    // Validar la información de la carrera.
    validar(carrera, anterior) {

        const errores = {};

        const escuelas = this.escuelas.filter(escuela => escuela.activo !== false);

        const directores = this.obtenerDirectores();

        // Validación del código.
        if (!carrera.codigo) {

            errores.codigo =
                I18n.t("El código de la carrera es obligatorio.");

        } else if (carrera.codigo.length > 20) {

            errores.codigo =
                I18n.t("El código debe tener un máximo de 20 caracteres.");

        } else if (

            !anterior &&

            !/^[A-Z0-9-]+$/.test(carrera.codigo)

        ) {

            errores.codigo =
                I18n.t("El código solo puede contener letras, números y guiones.");

        }

        // Validación del nombre.
        if (!carrera.nombre) {

            errores.nombre =
                I18n.t("El nombre de la carrera es obligatorio.");

        } else if (carrera.nombre.length > 100) {

            errores.nombre =
                I18n.t("El nombre debe tener un máximo de 100 caracteres.");
        }

        // Validación de la escuela.
        if (!carrera.escuelaCodigo) {

            errores.escuela =
                I18n.t("Seleccione una escuela.");

        } else if (

            carrera.escuelaCodigo !== anterior?.escuelaCodigo &&
            !escuelas.some(escuela =>

                String(escuela.codigo) ===
                carrera.escuelaCodigo

            )

        ) {

            errores.escuela =
                I18n.t("La escuela seleccionada no está disponible.");
        }

        // Validación del director.
        if (!carrera.directorId) {

            errores.director =
                I18n.t("Seleccione un director de carrera.");

        } else if (

            carrera.directorId !== anterior?.directorId &&
            !directores.some(usuario =>

                String(usuario.id) ===
                carrera.directorId

            )

        ) {

            errores.director =
                I18n.t("Seleccione un usuario con rol de director.");
        }

        return errores;
    },

    // Inicializar el formulario.
    async iniciar() {
        const sesion = await Autenticacion.listo;
        if (!sesion) return;
        if (sesion.rol !== "admin") {
            this.mostrarMensaje(I18n.t("Esta operación requiere un perfil de administrador."));
            return;
        }


        const formulario = document.getElementById(
            "form-carrera"
        );

        if (!formulario) return;

        const parametros = new URLSearchParams(
            window.location.search
        );

        const codigoEditar = parametros.get("codigo");

        const modoEdicion = parametros.has("codigo");

        const titulo = document.getElementById(
            "tituloCarrera"
        );

        const descripcion = document.getElementById(
            "descripcionCarrera"
        );

        const botonGuardar = document.getElementById(
            "botonGuardarCarrera"
        );

        const botonRestablecer = document.getElementById(
            "botonRestablecerCarrera"
        );

        const botonSalir = document.getElementById(
            "botonSalirCarrera"
        );

        const campos = {

            codigo: {

                input: document.getElementById("codigo"),

                error: document.getElementById(
                    "errorCodigoCarrera"
                )
            },

            nombre: {

                input: document.getElementById("nombre"),

                error: document.getElementById(
                    "errorNombreCarrera"
                )
            },

            escuela: {

                input: document.getElementById("escuela"),

                error: document.getElementById(
                    "errorEscuelaCarrera"
                )
            },

            director: {

                input: document.getElementById("director"),

                error: document.getElementById(
                    "errorDirectorCarrera"
                )
            }
        };

        let carreraOriginal = null;

        let guardando = false;

        formulario.noValidate = true;

        botonRestablecer.hidden = false;

        this.limpiarMensaje();

        // Recuperar los valores originales.
        const restaurarDatos = () => {

            if (!carreraOriginal) return;

            campos.codigo.input.value =
                carreraOriginal.codigo;

            campos.nombre.input.value =
                carreraOriginal.nombre;

            campos.escuela.input.value =
                String(carreraOriginal.escuelaCodigo || "");

            campos.director.input.value =
                String(carreraOriginal.directorId || "");
        };

        // Cargar escuelas y directores.
        try {
            [this.escuelas, this.directores] = await Promise.all([
                Api.obtener("/escuelas"), Api.obtener("/usuarios/directores")
            ]);

            if (modoEdicion) {
                carreraOriginal = await Api.obtener("/carreras/" + encodeURIComponent(codigoEditar));
            }
            const escuelas = this.escuelas.filter(escuela => escuela.activo !== false);
            const directores = this.obtenerDirectores();
            this.opciones(campos.escuela.input, escuelas, escuela => escuela.codigo,
                escuela => `${escuela.nombre} (${escuela.codigo})`);
            this.opciones(campos.director.input, directores, usuario => usuario.id, usuario => {
                const homonimo = directores.some(otro => otro.id !== usuario.id && otro.nombre === usuario.nombre);
                return homonimo ? `${usuario.nombre} (${usuario.id})` : usuario.nombre;
            });

            if (modoEdicion) {
                const { escuelaCodigo, directorId, director } = carreraOriginal;
                if (escuelaCodigo && !escuelas.some(escuela => escuela.codigo === escuelaCodigo)) {
                    const escuela = this.escuelas.find(item => item.codigo === escuelaCodigo);
                    campos.escuela.input.add(new Option(I18n.t("{0} (asociación actual)", escuela?.nombre || escuelaCodigo), escuelaCodigo));
                }
                if (directorId && !directores.some(usuario => String(usuario.id) === String(directorId))) {
                    const usuario = this.directores.find(item => String(item.id) === String(directorId));
                    campos.director.input.add(new Option(I18n.t("{0} (asignación actual)", usuario?.nombre || director || I18n.t("Director no disponible")), directorId));
                }

                titulo.textContent = I18n.t("Modificar carrera");

                document.title =
                    I18n.t("Modificar carrera | Desarrollo Curricular y Docente");

                if (descripcion) {

                    descripcion.textContent =
                        I18n.t("Actualice los datos de la carrera seleccionada.");
                }

                botonGuardar.textContent = I18n.t("Guardar cambios");

                botonSalir.textContent = I18n.t("Cancelar");

                campos.codigo.input.readOnly = true;

                restaurarDatos();

            }

            // Advertir si faltan datos relacionados.
            if (!escuelas.length) {

                this.mostrarMensaje(

                    I18n.t("Primero debe registrar una escuela."),

                    "warning"

                );

            } else if (!directores.length) {

                this.mostrarMensaje(

                    I18n.t("Primero debe registrar un usuario con rol de director."),

                    "warning"

                );
            }

        } catch (error) {

            console.error(
                "Error al cargar el formulario:",
                error
            );

            this.mostrarMensaje(

                error.message

            );

            formulario.querySelectorAll(
                "input, select, button"
            ).forEach(elemento => {

                elemento.disabled = true;

            });

            return;
        }

        // Limpiar errores al modificar los campos.
        Object.values(campos).forEach(campo => {

            const limpiar = () => {

                this.limpiarError(campo);

                this.limpiarMensaje();
            };

            campo.input.addEventListener(
                "input",
                limpiar
            );

            campo.input.addEventListener(
                "change",
                limpiar
            );
        });

        // Convertir el código a mayúsculas.
        campos.codigo.input.addEventListener(
            "blur",
            () => {

                if (!modoEdicion) {

                    campos.codigo.input.value =
                        this.normalizarCodigo(
                            campos.codigo.input.value
                        );
                }
            }
        );

        botonGuardar.disabled = false;

        // Registrar o modificar una carrera.
        formulario.addEventListener("submit", async evento => {

            evento.preventDefault();

            if (guardando) return;

            this.limpiarMensaje();

            Object.values(campos).forEach(campo => {

                this.limpiarError(campo);

            });

            const carrera = {

                codigo: modoEdicion

                    ? carreraOriginal.codigo

                    : this.normalizarCodigo(
                        campos.codigo.input.value
                    ),

                nombre:
                    campos.nombre.input.value.trim(),

                escuelaCodigo:
                    campos.escuela.input.value,

                directorId:
                    campos.director.input.value
            };

            guardando = true;
            botonGuardar.disabled = true;

            try {
                const errores = this.validar(

                    carrera, carreraOriginal

                );

                // Mostrar errores de validación.
                if (Object.keys(errores).length > 0) {

                    Object.entries(errores).forEach(

                        ([clave, texto]) => {

                            this.mostrarError(
                                campos[clave],
                                texto
                            );
                        }
                    );

                    this.mostrarMensaje(

                        I18n.t("Revise los campos señalados antes de continuar.")

                    );

                    guardando = false;
                    botonGuardar.disabled = false;
                    campos[Object.keys(errores)[0]].input.focus();

                    return;
                }

                if (modoEdicion) {
                    await Api.actualizar("/carreras/" + encodeURIComponent(codigoEditar), carrera);
                } else {
                    await Api.crear("/carreras", carrera);
                }

                formulario.querySelectorAll(
                    "input, select, button"
                ).forEach(elemento => {

                    elemento.disabled = true;

                });

                this.mostrarMensaje(

                    modoEdicion

                        ? I18n.t("Carrera modificada correctamente.")

                        : I18n.t("Carrera registrada correctamente."),

                    "success"

                );

                // Regresar automáticamente al listado.
                setTimeout(() => {

                    window.location.href = "listado.html";

                }, 1500);

            } catch (error) {

                console.error(
                    "Error al guardar la carrera:",
                    error
                );

                guardando = false;
                botonGuardar.disabled = false;
                for (const [campo, mensaje] of Object.entries(error.errores || {})) {
                    const entrada = campos[campo === "directorId" ? "director" : campo === "escuelaCodigo" ? "escuela" : campo];
                    if (entrada) this.mostrarError(entrada, mensaje);
                }
                if (error.estado === 409) this.mostrarError(campos.codigo, error.message);
                this.mostrarMensaje(error.message);
            }
        });

        // Restablecer correctamente el formulario.
        formulario.addEventListener("reset", evento => {

            if (guardando) {

                evento.preventDefault();

                return;
            }

            if (modoEdicion) {

                // Impedir que el navegador vacíe los campos.
                evento.preventDefault();

                // Recuperar los valores originales.
                restaurarDatos();
            }

            Object.values(campos).forEach(campo => {

                this.limpiarError(campo);

            });

            this.limpiarMensaje();
        });
    }
};

document.addEventListener("DOMContentLoaded", () => {

    Carreras.iniciar();

});
