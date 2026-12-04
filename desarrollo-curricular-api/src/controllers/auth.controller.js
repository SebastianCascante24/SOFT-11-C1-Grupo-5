const crypto = require('node:crypto');
const { promisify } = require('node:util');
const almacen = require('../data/almacen');

const scrypt = promisify(crypto.scrypt);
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

// Compara la contrasena con el hash guardado: scrypt:salt:hash
async function contrasenaCorrecta(password, passwordHash) {
    if (typeof password !== 'string' || typeof passwordHash !== 'string') return false;

    const [algoritmo, salt, hashGuardado] = passwordHash.split(':');
    if (algoritmo !== 'scrypt' || !salt || !hashGuardado) return false;

    const esperado = Buffer.from(hashGuardado, 'hex');
    const calculado = await scrypt(password, salt, esperado.length);
    return crypto.timingSafeEqual(calculado, esperado);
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
        const valido = usuario && await contrasenaCorrecta(password, usuario.passwordHash);

        // mismo mensaje si el usuario no existe o la contrasena falla
        if (!valido) {
            return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos.' });
        }

        // el estado se revisa despues de la contrasena: solo se le dice a quien si sabe entrar
        if (usuario.activo === false) {
            return res.status(403).json({ mensaje: 'Su usuario está inactivo. Contacte al administrador.' });
        }

        await regenerarSesion(req);   // sesion nueva en cada login
        req.session.usuarioId = usuario.id;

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

function logout(req, res) {
    req.session.destroy(() => {
        res.clearCookie(COOKIE_SESION);
        res.status(204).send();
    });
}

module.exports = { login, sesion, logout };