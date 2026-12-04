const almacen = require('../data/almacen');

// Deja pasar solo si hay una sesion valida. Deja el usuario completo en req.usuario.
async function requiereSesion(req, res, next) {
    try {
        const id = req.session?.usuarioId;
        if (!id) {
            return res.status(401).json({ mensaje: 'Debe iniciar sesión.' });
        }

        // se consulta cada vez: un usuario desactivado o con otro rol se nota de inmediato
        const usuario = await almacen.buscar('usuarios', 'id', id);
        if (!usuario || usuario.activo === false || (usuario.versionSesion ?? null) !== (req.session.versionSesion ?? null)) {
            req.session.destroy(() => {});
            return res.status(401).json({ mensaje: 'Su sesión ya no es válida.' });
        }

        req.usuario = usuario;
        next();
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error interno del servidor' });
    }
}

// Se usa despues de requiereSesion. Ejemplo: requiereRol('admin')
function requiereRol(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.usuario?.rol)) {
            return res.status(403).json({ mensaje: 'No tiene permisos para esta acción.' });
        }
        next();
    };
}

module.exports = { requiereSesion, requiereRol };
