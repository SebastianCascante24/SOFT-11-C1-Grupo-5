'use strict';

const { createHash } = require('node:crypto');
const {
    contrasenaValida, protegerContrasena, verificarContrasena
} = require('../src/data/contrasenas');

const ROLES = [
    ['admin', 'Administración'],
    ['rectoria', 'Rectoría'],
    ['vice', 'Vicerrectoría'],
    ['dc', 'Currículo'],
    ['dir', 'Dirección']
];
const CAMPOS_DE_RELACION = ['codigo', 'directorId', 'escuelaCodigo', 'code', 'school', 'career',
    'sfia', 'topic', 'complexity', 'methodology', 'certifier'];

class ErrorSeed extends Error {}

function identidad(coleccion, clave, ObjectId) {
    const hex = createHash('sha256').update(`grupo5-demo-v1/${coleccion}/${clave}`).digest('hex');
    const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
    return { _id: new ObjectId(hex.slice(0, 24)), id };
}

function prepararRegistros(ObjectId) {
    const registros = [];
    const fecha = new Date().toISOString();

    function agregar(coleccion, clave, datos, coincidencias) {
        const ident = identidad(coleccion, clave, ObjectId);
        const documento = { _id: ident._id, ...datos };
        if (coleccion === 'usuarios' || coleccion === 'carreras') documento.id = ident.id;
        registros.push({ coleccion, clave, documento, coincidencias });
        return documento;
    }

    const usuarios = Object.fromEntries(ROLES.map(([rol, nombre], indice) => {
        const correo = `evaluacion.${rol}@grupo5.test`;
        const correoPersonal = `contacto.${rol}@grupo5.test`;
        const identificacion = `DEMO-PI5-0${indice + 1}`;
        const usuario = agregar('usuarios', rol, {
            identificacion, nombre: `Evaluación ${nombre}`, correo, correoPersonal,
            telefono: `0000000${indice + 1}`, nacimiento: '1990-01-01', genero: 'n',
            rol, activo: true, avatar: '👤', fechaRegistro: fecha
        }, [
            { identificacion },
            { correo: { $in: [correo, correoPersonal] } },
            { correoPersonal: { $in: [correo, correoPersonal] } }
        ]);
        return [rol, usuario];
    }));

    const director = usuarios.dir;
    const escuela = {
        codigo: 'DEMO-PI5-ESC', nombre: 'Escuela de Evaluación',
        director: director.nombre, directorId: director.id, activo: true
    };
    const carrera = {
        codigo: 'DEMO-PI5-CAR', nombre: 'Carrera de Evaluación',
        escuelaCodigo: escuela.codigo, director: director.nombre, directorId: director.id,
        activo: true, fechaRegistro: fecha
    };
    agregar('escuelas', escuela.codigo, escuela, [{ codigo: escuela.codigo }]);
    agregar('carreras', carrera.codigo, carrera, [{ codigo: carrera.codigo }]);

    const codigoCatalogo = 90501;
    const catalogos = [
        ['areas-sfia', 'Software de demostración'],
        ['tematicas', 'Diseño de aplicaciones'],
        ['metodologias', 'Aprendizaje por proyectos'],
        ['casas-certificadoras', 'Certificadora de Demostración'],
        ['niveles-complejidad', 'Introductorio']
    ];
    for (const [coleccion, nombre] of catalogos) {
        const datos = { codigo: codigoCatalogo, nombre, activo: true };
        if (coleccion !== 'casas-certificadoras') datos.descripcion = 'Registro ficticio de evaluación.';
        agregar(coleccion, codigoCatalogo, datos, [{ codigo: codigoCatalogo }]);
    }

    for (const [sufijo, status] of [['01', 'Borrador'], ['02', 'Pendiente de revisión']]) {
        const code = `DEMO-PI5-${sufijo}`;
        agregar('cursos', code, {
            code, name: `Diseño de aplicaciones ${sufijo}`, school: escuela.codigo, career: carrera.codigo,
            powerName: `Diseño de aplicaciones ${sufijo}`, ecommerce: 'No', currency: 'Colones',
            sfia: String(codigoCatalogo), topic: String(codigoCatalogo), complexity: String(codigoCatalogo),
            methodology: String(codigoCatalogo), credits: '2', classHours: '16', extraHours: '8',
            totalHours: 24, modality: 'Virtual', requirements: 'Ninguno',
            shortDescription: 'Introducción al diseño de aplicaciones.',
            metaDescription: 'Diseño de aplicaciones mediante ejercicios prácticos.',
            longDescription: 'El curso usa un proyecto ficticio para practicar el diseño de aplicaciones.',
            capabilities: 'Diseñar una aplicación básica.', keywords: ['diseño', 'aplicaciones'],
            certification: 'Sí', certifier: String(codigoCatalogo), metadata: 'Material de evaluación del proyecto.',
            creadoPor: director._id, status, createdAt: fecha, updatedAt: fecha
        }, [{ code }]);
    }
    return registros;
}

async function inicializarDemo(db, ObjectId, password) {
    if (!/^[a-z0-9_]+_demo$/.test(db.databaseName)) {
        throw new ErrorSeed('Seleccione una base aislada cuyo nombre termine en _demo.');
    }
    if (!contrasenaValida(password)) {
        throw new ErrorSeed('SEED_DEMO_PASSWORD debe cumplir la política de contraseñas del registro.');
    }

    const registros = prepararRegistros(ObjectId);
    // Detectar colisiones y cambios de acceso antes de insertar cualquier documento.
    for (const { coleccion, clave, documento, coincidencias } of registros) {
        const collection = db.collection(coleccion);
        const colision = await collection.findOne({
            _id: { $ne: documento._id }, $or: coincidencias
        }, { collation: { locale: 'en', strength: 2 }, projection: { _id: 1 } });
        if (colision) throw new ErrorSeed(`Ya existe un registro con la clave de demostración ${coleccion}/${clave}.`);

        const previo = await collection.findOne({ _id: documento._id });
        if (!previo) continue;
        if (coleccion === 'usuarios' && (
            previo.rol !== documento.rol || previo.activo !== true || previo.correo !== documento.correo ||
            previo.id !== documento.id || !await verificarContrasena(password, previo.passwordHash)
        )) {
            throw new ErrorSeed(`La cuenta de demostración ${clave} cambió o está inactiva. Se conservó su configuración.`);
        }
        if ((documento.activo === true && previo.activo === false) ||
            CAMPOS_DE_RELACION.some(campo => campo in documento && previo[campo] !== documento[campo])) {
            throw new ErrorSeed(`El estado o las relaciones de ${coleccion}/${clave} cambiaron. Se conservaron los datos existentes.`);
        }
    }

    let insertados = 0;
    for (const { coleccion, documento } of registros) {
        const collection = db.collection(coleccion);
        if (await collection.findOne({ _id: documento._id }, { projection: { _id: 1 } })) continue;
        const datos = { ...documento };
        if (coleccion === 'usuarios') datos.passwordHash = await protegerContrasena(password);
        const resultado = await collection.updateOne(
            { _id: documento._id }, { $setOnInsert: datos }, { upsert: true }
        );
        insertados += resultado.upsertedCount;
    }
    return { insertados, existentes: registros.length - insertados };
}

async function main() {
    const { SEED_MONGODB_URI, SEED_MONGODB_DATABASE, SEED_DEMO_PASSWORD } = process.env;
    // Validar la selección antes de abrir una conexión.
    if (!SEED_MONGODB_URI || !/^[a-z0-9_]+_demo$/.test(SEED_MONGODB_DATABASE ?? '')) {
        throw new ErrorSeed('Configure SEED_MONGODB_URI y SEED_MONGODB_DATABASE con una base aislada terminada en _demo.');
    }
    if (!contrasenaValida(SEED_DEMO_PASSWORD)) {
        throw new ErrorSeed('SEED_DEMO_PASSWORD debe cumplir la política de contraseñas del registro.');
    }
    let mongo;
    try {
        mongo = require('mongodb');
    } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND') throw error;
        throw new ErrorSeed('El controlador de MongoDB no está instalado. Consulte el README.');
    }
    const cliente = new mongo.MongoClient(SEED_MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    try {
        await cliente.connect();
        const { insertados, existentes } = await inicializarDemo(
            cliente.db(SEED_MONGODB_DATABASE), mongo.ObjectId, SEED_DEMO_PASSWORD
        );
        console.log(`Demostración inicializada. Insertados: ${insertados}. Existentes conservados: ${existentes}.`);
    } finally {
        await cliente.close();
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error(error instanceof ErrorSeed ? error.message : 'No se pudo inicializar la base de demostración.');
        process.exitCode = 1;
    });
}

module.exports = { inicializarDemo };
