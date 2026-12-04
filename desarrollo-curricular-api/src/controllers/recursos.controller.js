const { randomUUID } = require('node:crypto');
const almacen = require('../data/almacen');
const encolarOperacionCurricular = require('../data/operaciones-curriculares');
const RECURSOS = require('./recursos.config');

// Si algo falla de forma inesperada, responde 500 en vez de dejar la peticion colgada
function manejar(funcion) {
    return (req, res) => {
        const curricular = ['escuelas', 'carreras'].includes(req.config.coleccion);
        const ejecutar = () => funcion(req, res).catch((error) => {
            console.error(error);
            res.status(500).json({ mensaje: 'Error interno del servidor' });
        });
        if (!curricular) return ejecutar();
        return encolarOperacionCurricular(ejecutar);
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

    const esEscuela = config.coleccion === 'escuelas';
    if (!esEscuela) {
        const cambiaEscuela = Object.hasOwn(cambios, 'escuelaCodigo') && cambios.escuelaCodigo !== anterior?.escuelaCodigo;
        const codigo = cambiaEscuela ? cambios.escuelaCodigo : anterior?.escuelaCodigo;
        const reactiva = anterior?.activo === false && cambios.activo === true;
        if (!anterior || cambiaEscuela || reactiva) {
            const escuela = typeof codigo === 'string' && codigo && await almacen.buscar('escuelas', 'codigo', codigo);
            if (!escuela || escuela.activo === false) {
                errores.escuelaCodigo = 'Seleccione una escuela activa.';
            }
        }
    }

    const usaId = Object.hasOwn(cambios, 'directorId');
    const cambiaId = usaId && cambios.directorId !== anterior?.directorId;
    const usaNombre = esEscuela && !usaId && Object.hasOwn(cambios, 'director');
    const cambiaNombre = usaNombre && cambios.director !== anterior?.director;

    if (!anterior || cambiaId || cambiaNombre) {
        const directores = (await almacen.listar('usuarios')).filter(usuario => usuario.rol === 'dir');
        const candidatos = usaId
            ? directores.filter(usuario => typeof cambios.directorId === 'string' &&
                cambios.directorId && String(usuario.id) === cambios.directorId)
            : directores.filter(usuario => usaNombre && cambios.director &&
                usuario.nombre?.trim() === cambios.director);
        const [director] = candidatos;
        if (candidatos.length !== 1 || !director.id || director.activo === false) {
            errores[usaNombre ? 'director' : 'directorId'] = candidatos.length > 1
                ? 'Hay más de un director con ese nombre. Seleccione su identificador.'
                : 'Seleccione un director activo.';
        } else {
            // Mantener el nombre para los listados y las asignaciones históricas.
            cambios.directorId = String(director.id);
            cambios.director = director.nombre.trim();
        }
    } else if (esEscuela) {
        delete cambios.director;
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
    if (curricular && Object.hasOwn(cuerpo, 'activo') && typeof cuerpo.activo !== 'boolean') {
        return res.status(400).json({ mensaje: 'El estado no es válido.' });
    }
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
        const errores = await validarDatosCurriculares(config, cambios, anterior);
        if (Object.keys(errores).length) {
            return res.status(400).json({ mensaje: 'Revise los datos ingresados.', errores });
        }
        const esEscuela = config.coleccion === 'escuelas';
        const desactiva = anterior.activo !== false && cambios.activo === false;
        const cambiaEscuela = !esEscuela && Object.hasOwn(cambios, 'escuelaCodigo') &&
            cambios.escuelaCodigo !== anterior.escuelaCodigo;
        if (desactiva || cambiaEscuela) {
            const codigo = anterior.codigo;
            const carreras = esEscuela ? await almacen.listar('carreras') : [];
            if (carreras.some(carrera => carrera.activo !== false && carrera.escuelaCodigo === codigo)) {
                return res.status(409).json({ mensaje: 'La escuela tiene carreras activas asociadas.' });
            }
            const cursos = await almacen.listar('cursos');
            if (cursos.some(curso => curso.activo !== false && (esEscuela
                ? (curso.school ?? curso.escuelaCodigo ?? curso.escuela) === codigo
                : (curso.career ?? curso.carreraCodigo ?? curso.carrera) === codigo))) {
                return res.status(409).json({
                    mensaje: esEscuela
                        ? 'La escuela tiene cursos activos asociados.'
                        : 'La carrera tiene cursos activos asociados.'
                });
            }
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
