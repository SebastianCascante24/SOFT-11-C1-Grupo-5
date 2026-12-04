const EstadoCurricular = {
    indicador(registro) {
        const activo = registro.activo !== false;
        const indicador = document.createElement("span");
        indicador.className = activo ? "badge text-bg-success" : "badge text-bg-secondary";
        indicador.textContent = activo ? "Activa" : "Inactiva";
        return indicador;
    },

    botonDesactivar(recurso, registro, indicador) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn btn-outline-danger btn-sm";
        boton.textContent = "Desactivar";
        boton.setAttribute("aria-label", `Desactivar ${registro.nombre}`);
        boton.addEventListener("click", async () => {
            boton.disabled = true;
            try {
                const confirmado = await Modal.confirmar({
                    titulo: `Desactivar ${registro.nombre}`,
                    mensaje: "Se conservará el registro y dejará de estar disponible para nuevas asociaciones.",
                    textoConfirmar: "Desactivar",
                    estiloConfirmar: "danger"
                });
                if (!confirmado) return;
                const actualizado = await Api.actualizar(`/${recurso}/${encodeURIComponent(registro.codigo)}`, { activo: false });
                Object.assign(registro, actualizado);
                indicador.textContent = "Inactiva";
                indicador.className = "badge text-bg-secondary";
                indicador.tabIndex = -1;
                boton.remove();
                indicador.focus();
                Notificacion.mostrar("exito", `${registro.nombre} se desactivó.`);
            } catch (error) {
                Notificacion.mostrar("error", error.message);
            } finally {
                boton.disabled = false;
                if (boton.isConnected) boton.focus();
            }
        });
        return boton;
    }
};
