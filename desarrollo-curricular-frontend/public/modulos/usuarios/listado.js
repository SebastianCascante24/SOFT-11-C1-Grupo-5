
/*
 * Módulo: Gestión de usuarios
 * HU-08: Consultar usuarios registrados
 * Proyecto Integrador - Grupo 5
 *
 * Lógica independiente del listado de usuarios.
 * Migración a Bootstrap - Tercera iteración.
 */

const ListadoUsuarios = {

    usuarios: [],

    generos: {
        f: I18n.t("Femenino"),
        m: I18n.t("Masculino"),
        o: I18n.t("Otro"),
        n: I18n.t("Prefiero no indicarlo")
    },

    roles: {
        admin: I18n.t("Administrador"),
        rectoria: I18n.t("Rectoría"),
        vice: I18n.t("Vicerrectoría"),
        dc: I18n.t("Desarrollo Curricular"),
        dir: I18n.t("Dirección de Escuela / Carrera")
    },

    // Mostrar mensajes integrados en la interfaz.
    mostrarMensaje(texto, tipo = "normal") {

        const mensaje = document.getElementById("mensaje");

        if (!mensaje) return;

        mensaje.className = tipo === "normal"
            ? "text-muted small mb-3"
            : `alert alert-${tipo} mb-3`;

        mensaje.setAttribute(
            "role",
            tipo === "danger" ? "alert" : "status"
        );

        mensaje.textContent = texto;
    },

    // Convertir la fecha al formato de Costa Rica.
    formatearFecha(valor) {

        if (!valor) {
            return I18n.t("No disponible");
        }

        const fecha = new Date(valor);

        if (Number.isNaN(fecha.getTime())) {
            return I18n.t("No disponible");
        }

        return fecha.toLocaleDateString(I18n.locale);
    },

    // Crear una celda de la tabla.
    crearCelda(valor) {

        const celda = document.createElement("td");

        celda.textContent = valor || I18n.t("No disponible");

        return celda;
    },

    // Crear los botones de acciones.
    crearAcciones(usuario) {

        const celda = document.createElement("td");

        const acciones = document.createElement("div");

        acciones.className = "acciones-tabla d-flex flex-wrap flex-lg-nowrap align-items-center gap-1";

        // Botón editar usuario seleccionado.
        const enlaceEditar = document.createElement("a");

        enlaceEditar.href =
            "editar.html?id=" +
            encodeURIComponent(usuario.id);

        enlaceEditar.textContent = I18n.t("Modificar");

        enlaceEditar.className =
            "btn btn-secondary btn-sm";

        acciones.appendChild(enlaceEditar);

        // Botón consultar perfil del usuario seleccionado.
        const enlacePerfil = document.createElement("a");

        enlacePerfil.href =
            "perfil.html?id=" +
            encodeURIComponent(usuario.id);

        enlacePerfil.textContent = I18n.t("Ver perfil");

        enlacePerfil.className =
            "btn btn-secondary btn-sm";

        acciones.appendChild(enlacePerfil);

        if (this.abrirConfirmacionEstado) {
            const botonEstado = document.createElement("button");
            const activo = usuario.activo !== false;
            botonEstado.type = "button";
            botonEstado.className = activo ? "btn btn-outline-danger btn-sm" : "btn btn-outline-success btn-sm";
            botonEstado.textContent = activo ? I18n.t("Desactivar") : I18n.t("Activar");
            botonEstado.disabled = this.ultimoAdminId === usuario.id;
            if (botonEstado.disabled) botonEstado.setAttribute("aria-describedby", "advertencia-ultimo-admin");
            botonEstado.dataset.usuarioEstado = usuario.id;
            botonEstado.addEventListener("click", () => this.abrirConfirmacionEstado(usuario));
            acciones.appendChild(botonEstado);
        }

        celda.appendChild(acciones);

        return celda;
    },

    // Construir la tabla de usuarios.
    renderizarTabla(usuarios) {
        const administradores = this.usuarios.filter(usuario => usuario.rol === "admin" && usuario.activo !== false);
        this.ultimoAdminId = administradores.length === 1 ? administradores[0].id : null;
        document.getElementById("advertencia-ultimo-admin").hidden = !this.ultimoAdminId;

        const tabla = document.getElementById("tabla-usuarios");

        if (!tabla) return;

        tabla.replaceChildren();

        usuarios.forEach(usuario => {

            const fila = document.createElement("tr");

            const valores = [

                usuario.nombre || I18n.t("No disponible"),

                usuario.correo || I18n.t("No disponible"),

                this.generos[usuario.genero] ||
                    usuario.genero ||
                    I18n.t("No disponible"),

                this.roles[usuario.rol] ||
                    usuario.rol ||
                    I18n.t("No disponible"),

                this.formatearFecha(usuario.fechaRegistro)
            ];

            valores.forEach(valor => {

                fila.appendChild(
                    this.crearCelda(valor)
                );

            });

            const estado = document.createElement("td");
            const indicador = document.createElement("span");
            const activo = usuario.activo !== false;
            indicador.className = activo ? "badge text-bg-success" : "badge text-bg-secondary";
            indicador.textContent = activo ? I18n.t("Activo") : I18n.t("Inactivo");
            estado.appendChild(indicador);
            fila.append(estado, this.crearAcciones(usuario));

            tabla.appendChild(fila);

        });
    },

    // Normalizar texto para facilitar las búsquedas.
    normalizarTexto(valor) {

        return String(valor || "")
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    },

    // Buscar usuarios por nombre o correo institucional.
    filtrarUsuarios(texto) {

        const busqueda = this.normalizarTexto(texto);

        const encontrados = this.usuarios.filter(usuario => {

            const nombre = this.normalizarTexto(usuario.nombre);

            const correo = this.normalizarTexto(usuario.correo);

            return nombre.includes(busqueda) ||
                correo.includes(busqueda);
        });

        this.renderizarTabla(encontrados);

        if (this.usuarios.length === 0) {

            this.mostrarMensaje(
                I18n.t("No existen usuarios registrados."),
                "info"
            );

        } else if (encontrados.length === 0) {

            this.mostrarMensaje(
                I18n.t("No se encontraron usuarios que coincidan con la búsqueda."),
                "info"
            );

        } else if (busqueda) {

            this.mostrarMensaje(
                I18n.t("Usuarios encontrados: {0}", encontrados.length)
            );

        } else {

            this.mostrarMensaje(
                I18n.t("Total de usuarios registrados: {0}", this.usuarios.length)
            );
        }
    },

    prepararCambioEstado(buscador, sesion) {
        const dialogo = document.getElementById("modal-estado-usuario");
        const texto = document.getElementById("texto-estado-usuario");
        const mensajeError = document.getElementById("error-estado-usuario");
        const confirmar = document.getElementById("confirmar-estado-usuario");
        const cancelar = document.getElementById("cancelar-estado-usuario");
        const modal = bootstrap.Modal.getOrCreateInstance(dialogo);
        let seleccionado;
        let guardando = false;

        this.abrirConfirmacionEstado = usuario => {
            seleccionado = usuario;
            const activar = usuario.activo === false;
            const accion = activar ? I18n.t("Activar") : I18n.t("Desactivar");
            texto.textContent = I18n.t("¿Desea {0} a {1}?", accion.toLowerCase(), usuario.nombre);
            if (!activar && String(usuario.id) === String(sesion.id)) {
                texto.textContent += I18n.t(" Está cambiando el estado de su propia cuenta.");
            }
            confirmar.textContent = accion;
            confirmar.className = activar ? "btn btn-success" : "btn btn-danger";
            confirmar.disabled = true;
            mensajeError.hidden = true;
            modal.show();
        };

        dialogo.addEventListener("shown.bs.modal", () => {
            confirmar.disabled = false;
            cancelar.focus();
        });
        dialogo.addEventListener("hide.bs.modal", evento => {
            if (guardando) evento.preventDefault();
        });
        dialogo.addEventListener("hidden.bs.modal", () => {
            const boton = Array.from(document.querySelectorAll("[data-usuario-estado]"))
                .find(elemento => elemento.dataset.usuarioEstado === String(seleccionado.id));
            (boton || buscador).focus();
            seleccionado = null;
        });

        confirmar.addEventListener("click", async () => {
            if (guardando || !seleccionado) return;
            guardando = true;
            confirmar.disabled = true;
            mensajeError.hidden = true;
            const usuario = seleccionado;
            const activo = usuario.activo === false;
            try {
                const ruta = "/usuarios/" + encodeURIComponent(usuario.id) + "/estado";
                const actualizado = await Api.actualizar(ruta, { activo });
                this.usuarios = this.usuarios.map(item => item.id === usuario.id ? actualizado : item);
                this.filtrarUsuarios(buscador.value);
                Notificacion.mostrar("exito", activo ? I18n.t("Usuario activado.") : I18n.t("Usuario inactivado."));
            } catch (error) {
                mensajeError.textContent = error.message;
                mensajeError.hidden = false;
                return;
            } finally {
                guardando = false;
                confirmar.disabled = false;
            }
            modal.hide();
        });
    },

    // Inicializar el listado.
    async iniciar() {
        if (!await Autenticacion.listo) return;

        const tabla = document.getElementById("tabla-usuarios");

        const buscador = document.getElementById("buscar-usuario");

        const mensaje = document.getElementById("mensaje");

        if (!tabla || !buscador || !mensaje) {
            return;
        }

        const sesion = Autenticacion.obtenerSesion();
        if (sesion?.rol !== "admin") {
            this.mostrarMensaje(I18n.t("Solo un administrador puede gestionar usuarios."), "danger");
            buscador.disabled = true;
            return;
        }

        try {

            this.usuarios = await Api.obtener("/usuarios");

        } catch (error) {

            console.error(
                "Error al consultar usuarios:",
                error
            );

            this.mostrarMensaje(
                error.message,
                "danger"
            );

            return;
        }

        document.getElementById("registrar-nuevo-usuario").classList.remove("d-none");
        this.prepararCambioEstado(buscador, sesion);

        // Mostrar todos los usuarios inicialmente.
        this.filtrarUsuarios("");

        // Actualizar resultados durante la búsqueda.
        buscador.addEventListener("input", () => {

            this.filtrarUsuarios(buscador.value);

        });
    }
};

// Ejecutar cuando el documento esté disponible.
document.addEventListener("DOMContentLoaded", () => {

    ListadoUsuarios.iniciar();

});
