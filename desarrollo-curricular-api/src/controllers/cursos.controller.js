const almacen = require('../data/almacen');

// Coleccion (archivo) donde se guardan los cursos
const COLECCION = 'cursos';

const ESTADO_APROBADO = 'Aprobado';
const ESTADO_DEVUELTO = 'Rechazado';
const OBSERVACIONES_MAXIMAS = 500;
const ESTADO_BORRADOR = 'Borrador';
const ESTADO_PENDIENTE = 'Pendiente de revisión';
// Estados que el formulario de registro puede asignar
const ESTADOS_FORMULARIO = [ESTADO_BORRADOR, ESTADO_PENDIENTE];

// Unicos campos que se aceptan al guardar un curso
const CAMPOS = [
    'code', 'name', 'powerName', 'school', 'career', 'ecommerce', 'openingDate', 'currency',
    'sfia', 'topic', 'credits', 'classHours', 'extraHours', 'modality', 'complexity',
    'requirements', 'desirable', 'program', 'shortDescription', 'metaDescription',
    'longDescription', 'competencies', 'capabilities', 'entryProfile', 'exitProfile',
    'keywords', 'certification', 'certifier', 'metadata'
];

// Si algo falla de forma inesperada, responde 500 en vez de dejar la peticion colgada
function manejar(funcion) {
    return (req, res) => {
        funcion(req, res).catch((error) => {
            console.error(error);
            res.status(500).json({ mensaje: 'Error interno del servidor' });
        });
    };
}

function texto(valor) {
    return String(valor ?? '').trim();
}

// Se queda solo con los campos permitidos y normaliza los tipos
function prepararCurso(cuerpo) {
    const curso = {};
    CAMPOS.forEach((campo) => {
        if (cuerpo[campo] === undefined || cuerpo[campo] === null) return;
        curso[campo] = Array.isArray(cuerpo[campo]) ? cuerpo[campo] : texto(cuerpo[campo]);
    });

    curso.code = texto(curso.code);
    curso.name = texto(curso.name);

    // Las palabras clave se guardan como lista
    if (typeof curso.keywords === 'string') {
        curso.keywords = curso.keywords.split(',').map(texto).filter(Boolean);
    }

    // Los campos condicionales solo aplican cuando su opcion es "Sí"
    if (curso.ecommerce !== 'Sí') curso.openingDate = '';
    if (curso.certification !== 'Sí') curso.certifier = '';

    // El total de horas siempre lo calcula el servidor
    curso.totalHours = Number(curso.classHours || 0) + Number(curso.extraHours || 0);
    return curso;
}

const ETIQUETAS_OBLIGATORIAS = {
    school: 'Seleccione la escuela.',
    career: 'Seleccione una carrera de la escuela.',
    code: 'Ingrese el código del curso.',
    name: 'Ingrese el nombre del curso.',
    powerName: 'Ingrese el nombre en Power Accounts.',
    ecommerce: 'Seleccione una opción.',
    currency: 'Seleccione la moneda.',
    sfia: 'Seleccione un área SFIA.',
    topic: 'Seleccione una temática.',
    credits: 'Ingrese un número de créditos válido.',
    classHours: 'Ingrese un número de horas válido.',
    extraHours: 'Ingrese un número de horas válido.',
    modality: 'Seleccione la modalidad.',
    complexity: 'Seleccione el nivel de complejidad.',
    requirements: 'Ingrese los requisitos o indique «Ninguno».',
    shortDescription: 'Ingrese la descripción corta del curso.',
    metaDescription: 'Ingrese la meta descripción del curso.',
    longDescription: 'Ingrese la descripción larga del curso.',
    capabilities: 'Complete las capacidades específicas.',
    keywords: 'Ingrese mínimo una palabra clave válida.',
    metadata: 'Ingrese la metadata del curso.'
};

// Reglas que aplican siempre (borrador o envio). Devuelve { campo: mensaje }.
function validarFormato(curso) {
    const errores = {};

    if (!curso.school) errores.school = ETIQUETAS_OBLIGATORIAS.school;

    if (!curso.code) {
        errores.code = ETIQUETAS_OBLIGATORIAS.code;
    } else if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,29}$/.test(curso.code)) {
        errores.code = 'Use entre 2 y 30 caracteres: letras, números, punto, guion o guion bajo.';
    }

    if (!curso.name) {
        errores.name = ETIQUETAS_OBLIGATORIAS.name;
    } else if (curso.name.length < 3 || curso.name.length > 150) {
        errores.name = 'El nombre del curso debe tener entre 3 y 150 caracteres.';
    }

    if ((curso.powerName || '').length > 40) errores.powerName = 'Máximo 40 caracteres.';
    if ((curso.program || '').length > 100) errores.program = 'El programa no puede superar 100 caracteres.';
    if ((curso.shortDescription || '').length > 250) errores.shortDescription = 'Máximo 250 caracteres.';
    if ((curso.metaDescription || '').length > 150) errores.metaDescription = 'Máximo 150 caracteres.';

    ['credits', 'classHours', 'extraHours'].forEach((campo) => {
        if (!curso[campo]) return;
        const n = Number(curso[campo]);
        if (!Number.isInteger(n) || n < (campo === 'credits' ? 1 : 0)) {
            errores[campo] = campo === 'credits'
                ? 'Los créditos deben ser un entero mayor o igual a 1.'
                : 'Ingrese un entero mayor o igual a 0.';
        }
    });

    return errores;
}

// Reglas extra para enviar el curso a revision: todo lo obligatorio debe venir completo
function validarEnvio(curso) {
    const errores = {};

    Object.keys(ETIQUETAS_OBLIGATORIAS).forEach((campo) => {
        const valor = curso[campo];
        const vacio = Array.isArray(valor) ? valor.length === 0 : !valor;
        if (vacio) errores[campo] = ETIQUETAS_OBLIGATORIAS[campo];
    });

    if (curso.ecommerce === 'Sí' && !curso.openingDate) {
        errores.openingDate = 'Ingrese la fecha de apertura.';
    }
    if (curso.certification === 'Sí' && !curso.certifier) {
        errores.certifier = 'Seleccione la casa certificadora.';
    }
    if (Array.isArray(curso.keywords) && curso.keywords.some((p) => p.length < 2 || p.length > 30)) {
        errores.keywords = 'Cada palabra clave debe tener entre 2 y 30 caracteres.';
    }
    return errores;
}

// Valida el cuerpo completo. Devuelve { errores } o null si todo esta bien.
function validar(curso, estado) {
    const errores = validarFormato(curso);
    if (estado === ESTADO_PENDIENTE) {
        // los errores de formato tienen prioridad sobre el "campo vacio"
        Object.assign(errores, { ...validarEnvio(curso), ...errores });
    }
    return Object.keys(errores).length > 0 ? errores : null;
}

function respuestaInvalida(res, errores) {
    res.status(400).json({
        mensaje: 'Hay datos que necesitan revisión.',
        errores
    });
}

// Busca un curso por codigo sin distinguir mayusculas
async function buscarPorCodigo(codigo) {
    const objetivo = texto(codigo).toLowerCase();
    const cursos = await almacen.listar(COLECCION);
    return cursos.find((curso) => String(curso.code).toLowerCase() === objetivo) || null;
}

const listar = manejar(async (req, res) => {
    res.json(await almacen.listar(COLECCION));
});

const buscar = manejar(async (req, res) => {
    const curso = await buscarPorCodigo(req.params.codigo);
    if (!curso) return res.status(404).json({ mensaje: 'Curso no encontrado' });
    res.json(curso);
});

const crear = manejar(async (req, res) => {
    const cuerpo = req.body || {};
    const estado = cuerpo.status ?? ESTADO_BORRADOR;
    if (!ESTADOS_FORMULARIO.includes(estado)) {
        return res.status(400).json({ mensaje: 'El estado del curso no es válido.' });
    }

    const curso = prepararCurso(cuerpo);
    const errores = validar(curso, estado);
    if (errores) return respuestaInvalida(res, errores);

    if (await buscarPorCodigo(curso.code)) {
        return res.status(409).json({
            mensaje: 'Ya existe un curso con este código.',
            errores: { code: 'El código ya existe en los registros.' }
        });
    }

    const ahora = new Date().toISOString();
    const registro = { ...curso, status: estado, createdAt: ahora, updatedAt: ahora };
    await almacen.crear(COLECCION, registro);
    res.status(201).json(registro);
});

const actualizar = manejar(async (req, res) => {
    const existente = await buscarPorCodigo(req.params.codigo);
    if (!existente) return res.status(404).json({ mensaje: 'Curso no encontrado' });

    const cuerpo = req.body || {};
    const estado = cuerpo.status ?? existente.status ?? ESTADO_BORRADOR;
    if (!ESTADOS_FORMULARIO.includes(estado)) {
        return res.status(400).json({ mensaje: 'El estado del curso no es válido.' });
    }

    const curso = prepararCurso({ ...existente, ...cuerpo });
    const errores = validar(curso, estado);
    if (errores) return respuestaInvalida(res, errores);

    // Si cambio el codigo, no puede chocar con el de otro curso
    if (curso.code.toLowerCase() !== String(existente.code).toLowerCase()) {
        if (await buscarPorCodigo(curso.code)) {
            return res.status(409).json({
                mensaje: 'Ya existe un curso con este código.',
                errores: { code: 'El código ya existe en los registros.' }
            });
        }
    }

    const registro = {
        ...curso,
        status: estado,
        createdAt: existente.createdAt,
        updatedAt: new Date().toISOString()
    };
    if (registro.code === existente.code) {
        await almacen.actualizar(COLECCION, 'code', existente.code, registro);
    } else {
        // almacen.actualizar no permite cambiar la clave: se crea con el codigo nuevo y se elimina el anterior
        await almacen.crear(COLECCION, registro);
        await almacen.eliminar(COLECCION, 'code', existente.code);
    }
    res.json(registro);
});

// Lista los cursos que esperan revision (solo lo que muestra la tabla)
const pendientes = manejar(async (req, res) => {
    const cursos = await almacen.listar(COLECCION);
    res.json(
        cursos
            .filter((curso) => curso.status === ESTADO_PENDIENTE)
            .map(({ code, name, school }) => ({ code, name, school }))
    );
});

// Aprobar y devolver comparten las reglas: solo se revisa un curso pendiente
async function revisar(req, res, estadoNuevo) {
    const existente = await buscarPorCodigo(req.params.codigo);
    if (!existente) return res.status(404).json({ mensaje: 'Curso no encontrado' });

    if (existente.status !== ESTADO_PENDIENTE) {
        return res.status(409).json({ mensaje: 'El curso no está pendiente de revisión.' });
    }

    const observaciones = texto(req.body?.observaciones);

    if (observaciones.length > OBSERVACIONES_MAXIMAS) {
        const mensaje = `Las observaciones no pueden superar ${OBSERVACIONES_MAXIMAS} caracteres.`;
        return res.status(400).json({ mensaje, errores: { observaciones: mensaje } });
    }

    if (estadoNuevo === ESTADO_DEVUELTO && observaciones === '') {
        const mensaje = 'Las observaciones son obligatorias para devolver el curso.';
        return res.status(400).json({ mensaje, errores: { observaciones: mensaje } });
    }

    const ahora = new Date().toISOString();
    const actualizado = await almacen.actualizar(COLECCION, 'code', existente.code, {
        status: estadoNuevo,
        observaciones,
        fechaRevision: ahora,
        revisadoPor: req.usuario.nombre,
        updatedAt: ahora
    });

    res.json(actualizado);
}

const aprobar = manejar((req, res) => revisar(req, res, ESTADO_APROBADO));
const devolver = manejar((req, res) => revisar(req, res, ESTADO_DEVUELTO));

module.exports = { listar, buscar, crear, actualizar, pendientes, aprobar, devolver };
