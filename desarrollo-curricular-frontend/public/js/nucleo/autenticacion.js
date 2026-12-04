/*
 * autenticacion.js
 * sesion del usuario que inicio sesion
 * la sesion vive en el servidor (cookie); aqui solo se guarda una copia de sus datos
 * requiere api.js cargado antes
 */
const Autenticacion = {
    rutaLogin: new URL('../../modulos/autenticacion/login.html', document.currentScript.src).href,
    rutaPerfil: new URL('../../modulos/usuarios/perfil.html', document.currentScript.src).href,

    sesion: null,   // { id, nombre, correo, rol, avatar } o null
    listo: null,    // promesa: se resuelve cuando ya se sabe si hay sesion

    async iniciarSesion(usuario, password) {
        this.sesion = await Api.crear('/auth/login', { usuario, password });
        return this.sesion;
    },

    async cargarSesion() {
        try {
            this.sesion = await Api.obtener('/auth/sesion');
        } catch (error) {
            this.sesion = null;
        }
        return this.sesion;
    },

    obtenerSesion() {
        return this.sesion;
    },

    actualizarPerfil({ id, nombre, avatar }) {
        if (this.sesion?.id !== id) return;
        Object.assign(this.sesion, { nombre, avatar });
        this.actualizarEncabezado();
    },

    actualizarEncabezado() {
        const avatar = document.getElementById('encabezado-avatar');
        if (avatar && this.sesion) {
            avatar.textContent = this.sesion.avatar || (this.sesion.nombre || 'A').charAt(0).toUpperCase();
        }
        const opcion = document.querySelector('.app-menu a[href$="modulos/usuarios/listado.html"]');
        opcion?.closest('li')?.toggleAttribute('hidden', this.sesion?.rol !== 'admin');
    },

    estaAutenticado() {
        return this.sesion !== null;
    },

    async protegerPagina() {
        const esLogin = window.location.pathname === new URL(this.rutaLogin).pathname;
        if (esLogin) return null;

        // la pagina se oculta hasta saber si hay sesion
        document.documentElement.style.visibility = 'hidden';
        const sesion = await this.cargarSesion();

        if (!sesion) {
            window.location.replace(this.rutaLogin);
            return null;
        }

        document.documentElement.style.visibility = '';
        this.actualizarEncabezado();
        return sesion;
    },

    async cerrarSesion() {
        try {
            await Api.crear('/auth/logout');
        } catch (error) {
            if (typeof Notificacion !== 'undefined') {
                Notificacion.mostrar('error', 'No se pudo cerrar la sesión. Intente de nuevo.');
            }
            return;
        }
        this.sesion = null;
        window.location.replace(`${this.rutaLogin}?sesion=cerrada`);
    }
};

Autenticacion.listo = Autenticacion.protegerPagina();

window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) Autenticacion.listo = Autenticacion.protegerPagina();
});

document.addEventListener('DOMContentLoaded', () => {
    const botonCerrar = document.getElementById('encabezado-cerrar-sesion');
    if (botonCerrar) botonCerrar.addEventListener('click', () => Autenticacion.cerrarSesion());

    const avatar = document.getElementById('encabezado-avatar');
    if (!avatar) return;

    avatar.addEventListener('click', () => {
        window.location.href = Autenticacion.rutaPerfil;
    });

});
