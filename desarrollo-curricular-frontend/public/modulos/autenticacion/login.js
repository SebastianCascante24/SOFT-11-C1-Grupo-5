const Login = (function () {
    'use strict';

    const RUTA_INICIO = '../../index.html';

    let formulario = null;
    let errorGeneral = null;
    let campoUsuario = null;
    let campoContrasena = null;
    let botonIniciar = null;

    function validarObligatorio(campo, mensaje) {
        if (Validadores.estaVacio(campo.value)) {
            Notificacion.mostrarErrorCampo(campo, mensaje);
            return false;
        }
        Notificacion.limpiarErrorCampo(campo);
        return true;
    }

    function buscarUsuarioRegistrado(identificador) {
        return Usuarios.obtenerTodos().find(
            (usuario) => String(usuario.correo).toLowerCase() === identificador
        ) || null;
    }

    function mostrarFalloLogin(mensaje) {
        Notificacion.mostrarErrorGeneral(errorGeneral, mensaje);
        campoContrasena.value = '';
        campoUsuario.focus();
    }

    async function manejarEnvio(evento) {
        evento.preventDefault();
        Notificacion.limpiarErrorGeneral(errorGeneral);

        const usuarioValido = validarObligatorio(campoUsuario, I18n.t('Ingrese su usuario.'));
        const contrasenaValida = validarObligatorio(campoContrasena, I18n.t('Ingrese su contraseña.'));

        if (!usuarioValido || !contrasenaValida) {
            Notificacion.mostrarErrorGeneral(
                errorGeneral,
                I18n.t('Hay datos que necesitan revisión. Corrija los campos señalados.')
            );
            (usuarioValido ? campoContrasena : campoUsuario).focus();
            return;
        }

        botonIniciar.disabled = true;
        try {
            await Autenticacion.iniciarSesion(
                campoUsuario.value.trim().toLowerCase(),
                campoContrasena.value
            );
        } catch (error) {
            botonIniciar.disabled = false;
            mostrarFalloLogin(error.message);   // la API ya manda el mensaje listo para mostrar
            return;
        }

        Enrutador.irA(RUTA_INICIO);
    }

    function mostrarAvisoSesionCerrada() {
        const url = new URL(window.location.href);
        if (url.searchParams.get('sesion') !== 'cerrada') return;

        Notificacion.mostrar('info', I18n.t('Sesión cerrada correctamente.'));
        url.searchParams.delete('sesion');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    function iniciar() {
        formulario = document.getElementById('login-formulario');
        errorGeneral = document.getElementById('login-error-general');
        campoUsuario = document.getElementById('login-usuario');
        campoContrasena = document.getElementById('login-contrasena');
        botonIniciar = document.getElementById('login-boton-iniciar');

        formulario.addEventListener('submit', manejarEnvio);
        [campoUsuario, campoContrasena].forEach((campo) => {
            campo.addEventListener('input', () => Notificacion.limpiarErrorCampo(campo));
        });
        mostrarAvisoSesionCerrada();
    }

    return { iniciar };
})();

document.addEventListener('DOMContentLoaded', () => {
    if (
        typeof Api !== 'undefined' &&
        typeof Validadores !== 'undefined' &&
        typeof Notificacion !== 'undefined' &&
        typeof Autenticacion !== 'undefined'
    ) {
        Login.iniciar();
    } else {
        console.error('Faltan dependencias del módulo de inicio de sesión.');
    }
});