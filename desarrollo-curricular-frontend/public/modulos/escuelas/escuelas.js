
"use strict";

/*
 * Módulo: Gestión de escuelas
 * Registro y modificación de escuelas
 * Proyecto Integrador - Grupo 5
 * Integración con la API y Bootstrap.
 */

const Escuelas = {

    obtenerDirectores() {

        return this.directores.filter(usuario =>

            usuario.rol === "dir" &&

            String(usuario.nombre || "").trim() !== ""

        );
    },

    // Normalizar códigos para evitar duplicados.
    normalizarCodigo(codigo) {

        return String(codigo || "")
            .trim()
            .toUpperCase();
    },

    // Mostrar mensajes integrados en Bootstrap.
    mostrarMensaje(texto, tipo = "danger") {

        const mensaje = document.getElementById(
            "mensajeRegistro"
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

    // Limpiar mensajes anteriores.
    limpiarMensaje() {

        const mensaje = document.getElementById(
            "mensajeRegistro"
        );

        if (!mensaje) return;

        mensaje.textContent = "";

        mensaje.hidden = true;
    },

    // Mostrar errores debajo de cada campo.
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

    // Cargar directores en el selector.
    cargarDirectores(escuela = null) {
        const selector = document.getElementById("directorEscuela");
        const directores = this.obtenerDirectores();
        const directorId = String(escuela?.directorId ?? "");
        const conservar = Boolean(escuela) && !directores.some(usuario => String(usuario.id) === directorId);
        selector.replaceChildren(new Option(
            conservar ? I18n.t("{0} (asignación actual)", escuela.director || I18n.t("Director no disponible")) : I18n.t("Seleccione un director"),
            ""
        ));

        directores.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).forEach(usuario => {
            const homonimo = directores.some(otro => otro.id !== usuario.id && otro.nombre === usuario.nombre);
            selector.add(new Option(homonimo ? `${usuario.nombre} (${usuario.id})` : usuario.nombre, usuario.id));
        });

        selector.value = conservar ? "" : directorId;
        return directores.length;
    },

    // Validar los datos del formulario.
    validar(escuela, escuelaOriginal = null) {

        const errores = {};

        // Código de escuela.
        if (!escuela.codigo) {

            errores.codigo =
                I18n.t("El código de la escuela es obligatorio.");

        } else if (escuela.codigo.length > 20) {

            errores.codigo =
                I18n.t("El código debe tener un máximo de 20 caracteres.");

        } else if (

            !/^[A-Z0-9-]+$/.test(escuela.codigo)

        ) {

            errores.codigo =
                I18n.t("El código solo puede contener letras, números y guiones.");

        }

        // Nombre de escuela.
        if (!escuela.nombre) {

            errores.nombre =
                I18n.t("El nombre de la escuela es obligatorio.");

        } else if (escuela.nombre.length > 100) {

            errores.nombre =
                I18n.t("El nombre debe tener un máximo de 100 caracteres.");
        }

        if ((!escuelaOriginal || escuela.directorId) &&
            !this.obtenerDirectores().some(usuario => String(usuario.id) === escuela.directorId)) {
            errores.director = I18n.t("Seleccione un director activo.");
        }

        return errores;
    },

    // Inicializar el módulo.
    async iniciar() {
        const sesion = await Autenticacion.listo;
        if (!sesion) return;
        if (sesion.rol !== "admin") {
            this.mostrarMensaje(I18n.t("Esta operación requiere un perfil de administrador."));
            return;
        }


        const formulario = document.getElementById(
            "formularioEscuela"
        );

        if (!formulario) return;

        const parametros = new URLSearchParams(
            window.location.search
        );

        const codigoEditar = parametros.get("codigo");

        const modoEdicion = parametros.has("codigo");

        const tituloFormulario = document.getElementById(
            "tituloFormularioEscuela"
        );

        const botonGuardar = document.getElementById(
            "botonGuardarEscuela"
        );

        const campos = {

            codigo: {

                input: document.getElementById(
                    "codigoEscuela"
                ),

                error: document.getElementById(
                    "errorCodigo"
                )
            },

            nombre: {

                input: document.getElementById(
                    "nombreEscuela"
                ),

                error: document.getElementById(
                    "errorNombre"
                )
            },

            director: {

                input: document.getElementById(
                    "directorEscuela"
                ),

                error: document.getElementById(
                    "errorDirector"
                )
            }
        };

        let escuelaOriginal = null;

        let guardando = false;

        formulario.noValidate = true;

        this.limpiarMensaje();

        // Cargar los datos iniciales.
        try {
            this.directores = await Api.obtener("/usuarios/directores");

            if (modoEdicion) {

                tituloFormulario.textContent =
                    I18n.t("Modificar escuela");

                botonGuardar.textContent =
                    I18n.t("Guardar cambios");

                document.title =
                    I18n.t("Modificar escuela | Desarrollo Curricular y Docente");

                const descripcion = tituloFormulario.nextElementSibling;

                if (descripcion) {

                    descripcion.textContent =
                        I18n.t("Actualice los datos de la escuela seleccionada.");
                }

                escuelaOriginal = await Api.obtener("/escuelas/" + encodeURIComponent(codigoEditar));

                if (!escuelaOriginal) {

                    throw new Error(
                        I18n.t("No se encontró la escuela seleccionada.")
                    );
                }

                campos.codigo.input.value =
                    escuelaOriginal.codigo;

                campos.nombre.input.value =
                    escuelaOriginal.nombre;

                campos.codigo.input.readOnly = true;

                this.cargarDirectores(escuelaOriginal);

            } else {

                const cantidadDirectores =
                    this.cargarDirectores();

                if (cantidadDirectores === 0) {

                    this.mostrarMensaje(

                        I18n.t("No hay usuarios con rol de director. Registre un director antes de crear una escuela."),

                        "warning"

                    );
                }
            }

        } catch (error) {

            console.error(
                "Error al inicializar el formulario:",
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

        // Limpiar los errores al modificar un campo.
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

        // Registrar o modificar una escuela.
        formulario.addEventListener("submit", async evento => {

            evento.preventDefault();

            if (guardando) return;

            this.limpiarMensaje();

            Object.values(campos).forEach(campo => {

                this.limpiarError(campo);

            });

            const escuela = {

                codigo: modoEdicion

                    ? escuelaOriginal.codigo

                    : this.normalizarCodigo(
                        campos.codigo.input.value
                    ),

                nombre: campos.nombre.input.value.trim(),

                directorId: campos.director.input.value
            };

            guardando = true;
            botonGuardar.disabled = true;

            try {
                const errores = this.validar(

                    escuela,

                    escuelaOriginal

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
                    if (!escuela.directorId) delete escuela.directorId;
                    await Api.actualizar("/escuelas/" + encodeURIComponent(codigoEditar), escuela);
                } else {
                    await Api.crear("/escuelas", escuela);
                }

                formulario.querySelectorAll(
                    "input, select, button"
                ).forEach(elemento => {

                    elemento.disabled = true;

                });

                this.mostrarMensaje(

                    modoEdicion

                        ? I18n.t("Escuela modificada correctamente.")

                        : I18n.t("Escuela registrada correctamente."),

                    "success"

                );

                // Redireccionar automáticamente al listado.
                setTimeout(() => {

                    window.location.href = "listado.html";

                }, 1500);

            } catch (error) {

                console.error(
                    "Error al guardar la escuela:",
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

        // Restablecer el formulario.
        formulario.addEventListener("reset", evento => {

            if (guardando) {

                evento.preventDefault();

                return;
            }

            if (modoEdicion) {

                evento.preventDefault();

                campos.codigo.input.value =
                    escuelaOriginal.codigo;

                campos.nombre.input.value =
                    escuelaOriginal.nombre;

                this.cargarDirectores(escuelaOriginal);
            }

            Object.values(campos).forEach(campo => {

                this.limpiarError(campo);

            });

            this.limpiarMensaje();
        });
    }
};

// Ejecutar cuando el documento esté disponible.
document.addEventListener("DOMContentLoaded", () => {

    Escuelas.iniciar();

});
