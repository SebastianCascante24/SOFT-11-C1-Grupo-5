const EstadoCurricular = {
    indicador(registro) {
        const indicador = document.createElement("span");
        this.actualizarIndicador(indicador, registro);
        return indicador;
    },

    actualizarIndicador(indicador, registro) {
        const activo = registro.activo !== false;
        indicador.className = activo ? "badge text-bg-success" : "badge text-bg-secondary";
        indicador.textContent = I18n.t(activo ? "Activa" : "Inactiva");
    },

    botonCambiarEstado(recurso, registro, indicador, impedimento = "") {
        const boton = document.createElement("button");
        boton.type = "button";
        const actualizarBoton = () => {
            const activar = registro.activo === false;
            boton.className = activar ? "btn btn-outline-success btn-sm" : "btn btn-outline-danger btn-sm";
            boton.textContent = I18n.t(activar ? "Activar" : "Desactivar");
            boton.setAttribute("aria-label", I18n.t(activar ? "Activar {0}" : "Desactivar {0}", registro.nombre));
            if (activar && impedimento) boton.setAttribute("aria-disabled", "true");
            else boton.removeAttribute("aria-disabled");
        };
        actualizarBoton();
        boton.addEventListener("click", async () => {
            const activo = registro.activo === false;
            if (activo && impedimento) {
                Notificacion.mostrar("advertencia", impedimento);
                return;
            }
            boton.disabled = true;
            try {
                const confirmado = await Modal.confirmar({
                    titulo: I18n.t(activo ? "Activar {0}" : "Desactivar {0}", registro.nombre),
                    mensaje: activo
                        ? "El registro volverá a estar disponible para nuevas asociaciones."
                        : "Se conservará el registro y dejará de estar disponible para nuevas asociaciones.",
                    textoConfirmar: activo ? "Activar" : "Desactivar",
                    estiloConfirmar: activo ? "success" : "danger"
                });
                if (!confirmado) return;
                const actualizado = await Api.actualizar(`/${recurso}/${encodeURIComponent(registro.codigo)}`, { activo });
                Object.assign(registro, actualizado);
                this.actualizarIndicador(indicador, registro);
                actualizarBoton();
                Notificacion.mostrar("exito", I18n.t(activo ? "{0} se activó." : "{0} se desactivó.", registro.nombre));
            } catch (error) {
                Notificacion.mostrar("error", error.errores?.escuelaCodigo || error.message);
            } finally {
                boton.disabled = false;
                if (boton.isConnected) boton.focus();
            }
        });
        return boton;
    }
};
