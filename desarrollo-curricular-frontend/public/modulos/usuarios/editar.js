
/*
 * HU-09: Modificar usuarios registrados
 * Proyecto Integrador - Grupo 5
 * Integración con la API y Bootstrap.
 */

"use strict";

const EditarUsuario = {

    // Obtener la fecha máxima permitida: 18 años atrás.
    obtenerFechaMaximaNacimiento() {

        const hoy = new Date();
        const anio = hoy.getFullYear() - 18;
        const mes = hoy.getMonth();

        const ultimoDia = new Date(anio, mes + 1, 0).getDate();
        const dia = Math.min(hoy.getDate(), ultimoDia);

        return `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    },

    // Comprobar que la fecha exista realmente.
    esFechaValida(valor) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
            return false;
        }

        const fecha = new Date(valor + "T00:00:00");

        if (Number.isNaN(fecha.getTime())) {
            return false;
        }

        const [anio, mes, dia] = valor.split("-").map(Number);

        return anio > 0 &&
            fecha.getFullYear() === anio &&
            fecha.getMonth() + 1 === mes &&
            fecha.getDate() === dia &&
            fecha <= new Date();
    },

    // Validar que el usuario tenga al menos 18 años.
    esMayorDeEdad(nacimiento) {

        return this.esFechaValida(nacimiento) &&
            nacimiento <= this.obtenerFechaMaximaNacimiento();
    },

    mostrarMensaje(texto, tipo = "danger") {

        const mensaje = document.getElementById("mensaje-edicion");

        if (!mensaje) return;

        mensaje.className = `alert alert-${tipo}`;
        mensaje.textContent = texto;
        mensaje.hidden = false;

        mensaje.setAttribute(
            "role",
            tipo === "danger" ? "alert" : "status"
        );
    },

    limpiarErrores(formulario) {

        formulario.querySelectorAll(".is-invalid").forEach(campo => {

            campo.classList.remove("is-invalid");
            campo.removeAttribute("aria-invalid");

        });

        formulario.querySelectorAll(".invalid-feedback").forEach(elemento => {

            elemento.textContent = "";

        });

        const mensaje = document.getElementById("mensaje-edicion");

        if (mensaje) {

            mensaje.textContent = "";
            mensaje.hidden = true;

        }
    },

    mostrarErrores(errores) {

        Object.entries(errores).forEach(([id, texto]) => {

            const campo = document.getElementById(id);
            const error = document.getElementById("error-" + id);

            if (campo) {

                campo.classList.add("is-invalid");
                campo.setAttribute("aria-invalid", "true");

            }

            if (error) {
                error.textContent = texto;
            }
        });

        this.mostrarMensaje(I18n.t("Revise los campos señalados."));

        const primerCampo = Object.keys(errores)[0];

        if (primerCampo) {

            document.getElementById(primerCampo)?.focus();

        }
    },

    validar(datos) {

        const errores = {};

        if (!/^[A-Za-z0-9-]{5,20}$/.test(datos.identificacion)) {
            errores["editar-identificacion"] = I18n.t("Ingrese de 5 a 20 letras, números o guiones.");
        }

        // Validación del nombre completo.
        if (!datos.nombre) {

            errores["editar-nombre"] =
                I18n.t("Ingrese el nombre completo.");

        } else if (datos.nombre.length > 80) {

            errores["editar-nombre"] =
                I18n.t("Máximo 80 caracteres.");

        } else if (datos.nombre.split(/\s+/).length < 2) {

            errores["editar-nombre"] =
                I18n.t("Debe ingresar al menos un nombre y un apellido.");

        } else if (!/^[\p{L}]+(?:[ '’-][\p{L}]+)*$/u.test(datos.nombre)) {

            errores["editar-nombre"] =
                I18n.t("El nombre solo puede contener letras, espacios, apóstrofes y guiones.");
        }

        // Validación del correo institucional.
        if (
            !datos.correo ||
            datos.correo.length > 80 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)
        ) {

            errores["editar-correo"] =
                I18n.t("Ingrese un correo válido.");

        }

        // Validación del teléfono.
        const telefonoLimpio =
            datos.telefono.replace(/[\s()-]/g, "");

        if (!/^\+?\d{8,15}$/.test(telefonoLimpio)) {

            errores["editar-telefono"] =
                I18n.t("Ingrese un teléfono válido de 8 a 15 dígitos.");
        }

        // Validación de la fecha de nacimiento.
        if (!datos.nacimiento) {

            errores["editar-nacimiento"] =
                I18n.t("Ingrese la fecha de nacimiento.");

        } else if (!this.esFechaValida(datos.nacimiento)) {

            errores["editar-nacimiento"] =
                I18n.t("Ingrese una fecha de nacimiento válida.");

        } else if (!this.esMayorDeEdad(datos.nacimiento)) {

            errores["editar-nacimiento"] =
                I18n.t("El usuario debe tener al menos 18 años.");
        }

        // Validación del género.
        if (!["f", "m", I18n.t("o"), "n"].includes(datos.genero)) {

            errores["editar-genero"] =
                I18n.t("Seleccione una opción válida.");
        }

        // Validación del rol.
        if (!["admin", "rectoria", "vice", "dc", "dir"].includes(datos.rol)) {

            errores["editar-rol"] =
                I18n.t("Seleccione un rol válido.");
        }

        return errores;
    },

    async iniciar() {
        if (!await Autenticacion.listo) return;

        const formulario =
            document.getElementById("form-editar-usuario");

        if (!formulario) return;

        // Desactivar mensajes nativos del navegador.
        formulario.noValidate = true;

        const botonGuardar = formulario.querySelector(
            'button[type="submit"]'
        );

        const parametros =
            new URLSearchParams(window.location.search);

        const id = parametros.get("id");

        const sesion = Autenticacion.obtenerSesion();

        // Verificación de permisos del prototipo.
        if (!sesion || sesion.rol !== "admin") {

            this.mostrarMensaje(
                I18n.t("Solo el administrador puede modificar usuarios.")
            );

            if (botonGuardar) {
                botonGuardar.disabled = true;
            }

            return;
        }

        const ruta = "/usuarios/" + encodeURIComponent(id ?? "");
        let usuario;
        botonGuardar.disabled = true;
        try {
            if (!id) throw new Error(I18n.t("Indique el usuario que desea editar."));
            usuario = await Api.obtener(ruta);
        } catch (error) {
            this.mostrarMensaje(error.message);
            return;
        }
        botonGuardar.disabled = false;

        // Cargar los datos existentes.
        document.getElementById("editar-identificacion").value = usuario.identificacion || "";
        document.getElementById("editar-nombre").value =
            usuario.nombre || "";

        document.getElementById("editar-correo").value =
            usuario.correo || "";

        document.getElementById("editar-telefono").value =
            usuario.telefono || "";

        document.getElementById("editar-nacimiento").value =
            usuario.nacimiento || "";

        document.getElementById("editar-genero").value =
            usuario.genero || "";

        const campoRol = document.getElementById("editar-rol");
        campoRol.value = usuario.rol || "";
        if (usuario.ultimoAdminActivo) {
            campoRol.disabled = true;
            document.getElementById("advertencia-rol-admin").hidden = false;
        }

        // Restringir el calendario a mayores de edad.
        const campoNacimiento =
            document.getElementById("editar-nacimiento");

        if (campoNacimiento) {

            campoNacimiento.max =
                this.obtenerFechaMaximaNacimiento();
        }

        // Limpiar las validaciones al modificar un campo.
        const limpiarCampo = evento => {

            const campo = evento.target;

            if (!campo.id) return;

            campo.classList.remove("is-invalid");
            campo.removeAttribute("aria-invalid");

            const error =
                document.getElementById("error-" + campo.id);

            if (error) {
                error.textContent = "";
            }
        };

        formulario.addEventListener("input", limpiarCampo);
        formulario.addEventListener("change", limpiarCampo);

        let guardando = false;

        formulario.addEventListener("submit", async evento => {

            evento.preventDefault();

            if (guardando) return;

            this.limpiarErrores(formulario);

            const sesionActual = Autenticacion.obtenerSesion();

            if (!sesionActual || sesionActual.rol !== "admin") {

                this.mostrarMensaje(
                    I18n.t("No tiene permisos para realizar esta operación.")
                );

                return;
            }

            const datos = {

                identificacion: document.getElementById("editar-identificacion").value.trim(),

                nombre: document.getElementById("editar-nombre")
                    .value.trim(),

                correo: document.getElementById("editar-correo")
                    .value.trim().toLowerCase(),

                telefono: document.getElementById("editar-telefono")
                    .value.trim(),

                nacimiento: document.getElementById("editar-nacimiento")
                    .value,

                genero: document.getElementById("editar-genero")
                    .value,

                rol: campoRol.value
            };

            const errores = this.validar(datos);

            if (Object.keys(errores).length > 0) {

                this.mostrarErrores(errores);

                return;
            }

            if (usuario.correoPersonal === datos.correo) {
                this.mostrarErrores({
                    "editar-correo": I18n.t("El correo institucional debe ser diferente del personal.")
                });
                return;
            }

            guardando = true;
            botonGuardar.disabled = true;
            let destino = "listado.html";
            try {
                const actualizado = await Api.actualizar(ruta, datos);
                if (actualizado.id === sesionActual.id && actualizado.rol !== sesionActual.rol) {
                    await Autenticacion.cargarSesion();
                    Autenticacion.actualizarEncabezado();
                    if (actualizado.rol !== "admin") destino = "../../index.html";
                }
            } catch (error) {
                guardando = false;
                botonGuardar.disabled = false;
                const erroresApi = Api.erroresFormulario(error, "editar");
                if (Object.keys(erroresApi).length) this.mostrarErrores(erroresApi);
                else this.mostrarMensaje(error.message);
                return;
            }

            // Mostrar confirmación antes de redirigir.
            this.mostrarMensaje(

                I18n.t("Usuario actualizado correctamente."),

                "success"

            );

            // Regresar automáticamente al listado.
            setTimeout(() => {

                window.location.href = destino;

            }, 1500);

        });
    }
};

document.addEventListener("DOMContentLoaded", () => {

    EditarUsuario.iniciar();

});
