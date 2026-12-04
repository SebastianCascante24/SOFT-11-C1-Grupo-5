const almacen = require('../data/almacen');
const { verificarContrasena } = require('../data/contrasenas');
const COLECCION = 'usuarios';
const COOKIE_SESION = 'dcd.sid';

// Lo unico que el frontend necesita saber de la sesion
function datosSesion(usuario) {
    return {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        avatar: usuario.avatar
    };
}

function regenerarSesion(req) {
    return new Promise((resolver, rechazar) => {
        req.session.regenerate((error) => (error ? rechazar(error) : resolver()));
    });
}

async function login(req, res) {
    try {
        const correo = String(req.body?.usuario ?? '').trim().toLowerCase();
        const password = req.body?.password;

        if (correo === '' || typeof password !== 'string' || password === '') {
            return res.status(400).json({ mensaje: 'Ingrese usuario y contraseña.' });
        }

        const usuario = await almacen.buscar(COLECCION, 'correo', correo);
        const valido = usuario && await verificarContrasena(password, usuario.passwordHash);

        if (!valido || usuario.activo === false) {
            return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos.' });
        }

        await regenerarSesion(req);   // sesion nueva en cada login
        req.session.usuarioId = usuario.id;
        req.session.versionSesion = usuario.versionSesion ?? null;

        res.json(datosSesion(usuario));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al iniciar sesión.' });
    }
}

// Va detras de requiereSesion: aqui ya existe req.usuario
function sesion(req, res) {
    res.json(datosSesion(req.usuario));
}

function logout(req, res, next) {
    req.session.destroy(error => {
        if (error) return next(error);
        res.clearCookie(COOKIE_SESION);
        res.status(204).send();
    });
}

module.exports = { login, sesion, logout };
