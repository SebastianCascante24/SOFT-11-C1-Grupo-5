
const almacen = require('../data/almacen');
const crypto = require('node:crypto');
const { contrasenaValida, protegerContrasena } = require('../data/contrasenas');
const COLECCION = 'usuarios';

const ROLES = ['admin', 'rectoria', 'vice', 'dc', 'dir'];
const AVATARES = ['👤', '👩‍💻', '👨‍💻', '🎓', '⭐', '🌿'];
const GENEROS = ['f', 'm', 'o', 'n'];
const MENSAJE_ULTIMO_ADMIN = 'Debe quedar al menos un administrador activo. Active o asigne otro administrador antes de cambiar este rol o estado.';

async function esUltimoAdminActivo(usuario) {
    if (usuario?.rol !== 'admin' || usuario.activo === false) return false;
    const usuarios = await almacen.listar(COLECCION);
    return !usuarios.some(otro => otro.id !== usuario.id && otro.rol === 'admin' && otro.activo !== false);
}

function rechazarRetiroAdmin(res, campo) {
    return res.status(409).json({
        mensaje: MENSAJE_ULTIMO_ADMIN,
        errores: { [campo]: MENSAJE_ULTIMO_ADMIN }
    });
}

// Campos permitidos en las respuestas.
function limpiarUsuario(usuario) {
    const campos = [
        'id', 'identificacion', 'nombre', 'telefono',
        'correo', 'correoPersonal', 'nacimiento',
        'genero', 'rol', 'activo', 'avatar',
        'fechaRegistro', 'fechaModificacion'
    ];

    return Object.fromEntries(
        campos
            .filter(campo => Object.hasOwn(usuario, campo))
            .map(campo => [campo, usuario[campo]])
    );
}

// Normalizar los datos recibidos.
function texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

function normalizarDatos(datos) {
    return {
        identificacion: texto(datos.identificacion),
        nombre: texto(datos.nombre),
        telefono: texto(datos.telefono).replace(/[\s()-]/g, ''),
        correo: texto(datos.correo).toLowerCase(),
        correoPersonal: texto(datos.correoPersonal).toLowerCase(),
        nacimiento: texto(datos.nacimiento),
        genero: texto(datos.genero),
        rol: texto(datos.rol)
    };
}

// Validar correo electrónico.
function correoValido(correo) {
    return correo.length <= 80 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

// Comprobar que la persona sea mayor de edad.
function nacimientoValido(nacimiento) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nacimiento)) {
        return false;
    }

    const [anio, mes, dia] = nacimiento.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);

    if (
        fecha.getFullYear() !== anio ||
        fecha.getMonth() !== mes - 1 ||
        fecha.getDate() !== dia
    ) {
        return false;
    }

    const hoy = new Date();
    let edad = hoy.getFullYear() - anio;

    if (
        hoy.getMonth() < mes - 1 ||
        (hoy.getMonth() === mes - 1 && hoy.getDate() < dia)
    ) {
        edad--;
    }

    return edad >= 18;
}

// Validar los datos del usuario.
function validarUsuario(datos, esRegistro = true) {
    const errores = {};

    if (!/^[A-Za-z0-9-]{5,20}$/.test(datos.identificacion)) {
        errores.identificacion = 'Identificación inválida.';
    }

    if (
        datos.nombre.length > 80 ||
        datos.nombre.split(/\s+/).length < 2 ||
        !/^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u.test(datos.nombre)
    ) {
        errores.nombre = 'Ingrese un nombre completo válido.';
    }

    if (!/^\+?\d{8,15}$/.test(datos.telefono)) {
        errores.telefono = 'Número de teléfono inválido.';
    }

    if (!correoValido(datos.correo)) {
        errores.correo = 'Correo institucional inválido.';
    }

    if (
        (esRegistro || datos.correoPersonal) &&
        !correoValido(datos.correoPersonal)
    ) {
        errores.correoPersonal = 'Correo personal inválido.';
    }

    if (
        datos.correoPersonal &&
        datos.correo === datos.correoPersonal
    ) {
        errores.correoPersonal =
            'El correo personal debe ser diferente al institucional.';
    }

    if (!nacimientoValido(datos.nacimiento)) {
        errores.nacimiento =
            'Ingrese una fecha válida. Debe ser mayor de edad.';
    }

    if (!GENEROS.includes(datos.genero)) {
        errores.genero = 'Seleccione un género válido.';
    }

    if (!ROLES.includes(datos.rol)) {
        errores.rol = 'Seleccione un rol válido.';
    }

    return errores;
}

// Comprobar registros duplicados.
async function validarDuplicados(datos, idActual = null) {
    const usuarios = await almacen.listar(COLECCION);
    const errores = {};

    const otros = usuarios.filter(usuario =>
        String(usuario.id) !== String(idActual)
    );

    if (otros.some(usuario =>
        texto(usuario.identificacion).toLowerCase() ===
        datos.identificacion.toLowerCase()
    )) {
        errores.identificacion = 'La identificación ya está registrada.';
    }

    if (otros.some(usuario =>
        [usuario.correo, usuario.correoPersonal].some(correo =>
            texto(correo).toLowerCase() === datos.correo
        )
    )) {
        errores.correo = 'El correo institucional ya está registrado.';
    }

    if (datos.correoPersonal && otros.some(usuario =>
        [usuario.correo, usuario.correoPersonal].some(correo =>
            texto(correo).toLowerCase() === datos.correoPersonal
        )
    )) {
        errores.correoPersonal = 'El correo personal ya está registrado.';
    }

    return errores;
}

// Listar todos los usuarios.
async function listar(req, res) {
    try {
        const usuarios = await almacen.listar(COLECCION);

        res.json(usuarios.map(limpiarUsuario));
    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al listar los usuarios.'
        });
    }
}

// Proyección mínima para los selectores y las relaciones existentes.
async function listarDirectores(req, res) {
    try {
        const usuarios = await almacen.listar(COLECCION);
        res.json(usuarios.filter(usuario => usuario.rol === 'dir').map(usuario => ({
            id: usuario.id,
            nombre: usuario.nombre,
            rol: usuario.rol,
            activo: usuario.activo
        })));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al consultar los directores.' });
    }
}

// Buscar un usuario por su ID.
async function buscar(req, res) {
    try {
        const usuario = await almacen.buscar(
            COLECCION,
            'id',
            req.params.id
        );

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado.'
            });
        }

        res.json({ ...limpiarUsuario(usuario), ultimoAdminActivo: await esUltimoAdminActivo(usuario) });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al consultar el usuario.'
        });
    }
}

// Registrar un nuevo usuario.
async function crear(req, res) {
    try {
        const cuerpo = req.body || {};
        const datos = normalizarDatos(cuerpo);
        const errores = validarUsuario(datos);

        if (!contrasenaValida(cuerpo.password)) {
            errores.password =
                'La contraseña debe tener entre 8 y 15 caracteres, ' +
                'mayúsculas, minúsculas, números y símbolos.';
        }

        if (Object.keys(errores).length > 0) {
            return res.status(400).json({
                mensaje: 'Revise los datos ingresados.',
                errores
            });
        }

        const duplicados = await validarDuplicados(datos);

        if (Object.keys(duplicados).length > 0) {
            return res.status(409).json({
                mensaje: 'Existen datos duplicados.',
                errores: duplicados
            });
        }

        const usuario = {
            id: crypto.randomUUID(),
            ...datos,
            passwordHash: await protegerContrasena(cuerpo.password),
            activo: true,
            avatar: '👤',
            fechaRegistro: new Date().toISOString()
        };

        const registrado = await almacen.crear(
            COLECCION,
            usuario
        );

        res.status(201).json(limpiarUsuario(registrado));

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al registrar el usuario.'
        });
    }
}

// Actualizar un usuario existente.
async function actualizar(req, res, perfil = false) {
    try {
        const id = perfil ? req.usuario.id : req.params.id;
        const cuerpo = req.body || {};
        const camposPerfil = ['nombre', 'telefono', 'correoPersonal', 'nacimiento', 'genero', 'avatar'];
        if (perfil && Object.keys(cuerpo).some(campo => !camposPerfil.includes(campo))) {
            return res.status(403).json({ mensaje: 'El perfil solo permite editar los datos personales y el avatar.' });
        }

        if (Object.hasOwn(cuerpo, 'activo')) {
            return res.status(400).json({
                mensaje: 'Use la ruta de estado para activar o inactivar al usuario.'
            });
        }

        const usuario = await almacen.buscar(
            COLECCION,
            'id',
            id
        );

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado.'
            });
        }

        const camposPermitidos = [
            'identificacion',
            'nombre',
            'telefono',
            'correo',
            'correoPersonal',
            'nacimiento',
            'genero',
            'rol'
        ];

        const cambios = {};

        for (const campo of camposPermitidos) {
            if (Object.hasOwn(cuerpo, campo)) {
                cambios[campo] = cuerpo[campo];
            }
        }

        const datos = normalizarDatos({
            ...usuario,
            ...cambios
        });

        const errores = validarUsuario(datos, false);
        if (Object.hasOwn(cuerpo, 'avatar') && !AVATARES.includes(cuerpo.avatar)) {
            errores.avatar = 'Seleccione un avatar válido.';
        }

        if (Object.keys(errores).length > 0) {
            return res.status(400).json({
                mensaje: 'Revise los datos ingresados.',
                errores
            });
        }

        if (!perfil && datos.rol !== 'admin' && await esUltimoAdminActivo(usuario)) {
            return rechazarRetiroAdmin(res, 'rol');
        }

        const duplicados = await validarDuplicados(datos, id);

        if (Object.keys(duplicados).length > 0) {
            return res.status(409).json({
                mensaje: 'Existen datos duplicados.',
                errores: duplicados
            });
        }

        const datosActualizados = {};

        for (const campo of camposPermitidos) {
            if (Object.hasOwn(cambios, campo)) datosActualizados[campo] = datos[campo];
        }

        if (Object.hasOwn(cuerpo, 'avatar')) datosActualizados.avatar = cuerpo.avatar;

        datosActualizados.fechaModificacion =
            new Date().toISOString();

        const actualizado = await almacen.actualizar(
            COLECCION,
            'id',
            id,
            datosActualizados
        );

        if (!actualizado) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado.'
            });
        }

        res.json(limpiarUsuario(actualizado));

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar el usuario.'
        });
    }
}

async function cambiarEstado(req, res) {
    const activo = req.body?.activo;
    if (typeof activo !== 'boolean') {
        return res.status(400).json({
            mensaje: 'El estado activo debe ser un valor booleano.',
            errores: { activo: 'Indique true o false.' }
        });
    }

    try {
        if (!activo) {
            const previo = await almacen.buscar(COLECCION, 'id', req.params.id);
            if (await esUltimoAdminActivo(previo)) return rechazarRetiroAdmin(res, 'activo');
        }
        const usuario = await almacen.actualizar(COLECCION, 'id', req.params.id, {
            activo,
            ...(!activo ? { versionSesion: crypto.randomUUID() } : {}),
            fechaModificacion: new Date().toISOString()
        });
        if (!usuario) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
        }
        res.json(limpiarUsuario(usuario));
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al cambiar el estado del usuario.' });
    }
}

module.exports = {
    listar,
    listarDirectores,
    buscar,
    crear,
    actualizar,
    consultarPerfil: (req, res) => res.json(limpiarUsuario(req.usuario)),
    actualizarPerfil: (req, res) => actualizar(req, res, true),
    cambiarEstado
};
