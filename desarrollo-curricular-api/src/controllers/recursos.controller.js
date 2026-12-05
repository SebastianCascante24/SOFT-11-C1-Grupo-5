const { randomUUID } = require('node:crypto');
const almacen = require('../data/almacen');
const RECURSOS = require('./recursos.config');

// Si algo falla de forma inesperada, responde 500 en vez de dejar la peticion colgada
let operacionesCurriculares = Promise.resolve();

function manejar(funcion) {
    return (req, res) => {
        const curricular = ['escuelas', 'carreras'].includes(req.config.coleccion);
        const ejecutar = () => funcion(req, res).catch((error) => {
            console.error(error);
            res.status(500).json({ mensaje: 'Error interno del servidor' });
        });
        if (!curricular) return ejecutar();
        operacionesCurriculares = operacionesCurriculares.then(ejecutar, ejecutar);
        return operacionesCurriculares;
    };
}

// Se ejecuta cuando la ruta trae :recurso. Rechaza los que no estan en la lista blanca.
function validarRecurso(req, res, next, nombre) {
    const config = Object.hasOwn(RECURSOS, nombre) ? RECURSOS[nombre] : null;
    if (!config) {
        return res.status(404).json({ mensaje: 'Recurso no disponible' });
    }
    req.config = config;
    next();
}

// Convierte la clave al tipo esperado. Devuelve null si no es valida.
function normalizarClave(config, valor) {
    if (config.tipoClave === 'entero') {
        const numero = Number(valor);
        return Number.isInteger(numero) && numero > 0 ? numero : null;
    }
    const texto = String(valor ?? '').trim();
    return texto === '' ? null : texto;
}

// Se queda solo con los campos permitidos
function filtrarCampos(config, cuerpo) {
    const resultado = {};
    config.campos.forEach((campo) => {
        if (cuerpo[campo] !== undefined) resultado[campo] = cuerpo[campo];
    });
    return resultado;
}

// Quita los campos que nunca deben salir hacia el frontend
function limpiar(config, registro) {
    if (!config.ocultar) return registro;
    const copia = { ...registro };
    config.ocultar.forEach((campo) => delete copia[campo]);
    return copia;
}

async function validarDatosCurriculares(config, cambios, anterior) {
    if (!['escuelas', 'carreras'].includes(config.coleccion)) return {};

    const errores = {};
    if (!anterior || Object.hasOwn(cambios, 'nombre')) {
        cambios.nombre = typeof cambios.nombre === 'string' ? cambios.nombre.trim() : '';
        if (!cambios.nombre || cambios.nombre.length > 100) {
            errores.nombre = 'Ingrese un nombre de hasta 100 caracteres.';
        }
    }

    if (config.coleccion === 'carreras' && (!anterior || (Object.hasOwn(cambios, 'escuelaCodigo') && cambios.escuelaCodigo !== anterior.escuelaCodigo))) {
        const codigo = cambios.escuelaCodigo;
        const escuela = typeof codigo === 'string' && codigo && await almacen.buscar('escuelas', 'codigo', codigo);
        if (!escuela || escuela.activo === false) {
            errores.escuelaCodigo = 'Seleccione una escuela activa.';
        }
    }

    // Escuelas guarda el nombre por contrato. Carreras conserva el ID.
    const campo = config.coleccion === 'escuelas' ? 'director' : 'directorId';
    if (!anterior || (Object.hasOwn(cambios, campo) && cambios[campo] !== anterior[campo])) {
        const usuarios = await almacen.listar('usuarios');
        const valor = cambios[campo];
        const valido = typeof valor === 'string' && valor && usuarios.some(usuario =>
            usuario.rol === 'dir' && usuario.activo !== false && (campo === 'directorId'
                ? String(usuario.id) === valor
                : usuario.nombre?.trim() === valor)
        );
        if (!valido) errores[campo] = 'Seleccione un director activo.';
    }

    return errores;
}

const listar = manejar(async (req, res) => {
    const registros = await almacen.listar(req.config.coleccion);
    res.json(registros.map((registro) => limpiar(req.config, registro)));
});

const buscar = manejar(async (req, res) => {
    const { config } = req;
    const registro = await almacen.buscar(config.coleccion, config.clave, req.params.codigo);
    if (!registro) return res.status(404).json({ mensaje: 'Registro no encontrado' });
    res.json(limpiar(config, registro));
});

const crear = manejar(async (req, res) => {
    const { config } = req;
    const cuerpo = req.body || {};

    const curricular = ['escuelas', 'carreras'].includes(config.coleccion);
    let clave = normalizarClave(config, cuerpo[config.clave]);
    if (curricular && typeof cuerpo[config.clave] === 'string' && clave !== null) {
        clave = clave.toUpperCase();
    }
    if (curricular && (typeof cuerpo[config.clave] !== 'string' || !/^[A-Z0-9-]{1,20}$/.test(clave ?? ''))) {
        return res.status(400).json({
            mensaje: 'El código no es válido.',
            errores: { codigo: 'Use de 1 a 20 letras, números o guiones.' }
        });
    }
    if (clave === null) {
        return res.status(400).json({ mensaje: 'El código no es válido.' });
    }

    const existente = curricular
        ? (await almacen.listar(config.coleccion)).some(registro => String(registro[config.clave]).toUpperCase() === clave)
        : await almacen.buscar(config.coleccion, config.clave, clave);
    if (existente) {
        return res.status(409).json({ mensaje: config.mensajeDuplicado });
    }

    const registro = { ...filtrarCampos(config, cuerpo), [config.clave]: clave, activo: cuerpo.activo !== false };
    const errores = await validarDatosCurriculares(config, registro);
    if (Object.keys(errores).length) {
        return res.status(400).json({ mensaje: 'Revise los datos ingresados.', errores });
    }
    if (config.generarId) registro.id = randomUUID();
    if (config.registrarFecha) registro.fechaRegistro = new Date().toISOString();
    await almacen.crear(config.coleccion, registro);
    res.status(201).json(limpiar(config, registro));
});

const actualizar = manejar(async (req, res) => {
    const { config } = req;
    const cambios = filtrarCampos(config, req.body || {});
    delete cambios[config.clave];

    if (cambios.activo !== undefined && typeof cambios.activo !== 'boolean') {
        return res.status(400).json({ mensaje: 'El estado no es válido.' });
    }

    if (['escuelas', 'carreras'].includes(config.coleccion)) {
        const anterior = await almacen.buscar(config.coleccion, config.clave, req.params.codigo);
        if (!anterior) return res.status(404).json({ mensaje: 'Registro no encontrado' });
        if (config.coleccion === 'escuelas' && anterior.activo !== false && cambios.activo === false) {
            const carreras = await almacen.listar('carreras');
            if (carreras.some(carrera => carrera.activo !== false && carrera.escuelaCodigo === anterior.codigo)) {
                return res.status(409).json({ mensaje: 'La escuela tiene carreras activas asociadas.' });
            }
        }
        const errores = await validarDatosCurriculares(config, cambios, anterior);
        if (Object.keys(errores).length) {
            return res.status(400).json({ mensaje: 'Revise los datos ingresados.', errores });
        }
    }

    const registro = await almacen.actualizar(config.coleccion, config.clave, req.params.codigo, cambios);
    if (!registro) return res.status(404).json({ mensaje: 'Registro no encontrado' });
    res.json(limpiar(config, registro));
});

const eliminar = manejar(async (req, res) => {
    const { config } = req;

    if (!config.permiteEliminar) {
        return res.status(403).json({ mensaje: 'Este recurso no permite eliminar registros. Use desactivar.' });
    }

    const eliminado = await almacen.eliminar(config.coleccion, config.clave, req.params.codigo);
    if (!eliminado) return res.status(404).json({ mensaje: 'Registro no encontrado' });

    res.status(204).send(); // sin cuerpo
});

module.exports = { validarRecurso, listar, buscar, crear, actualizar, eliminar };