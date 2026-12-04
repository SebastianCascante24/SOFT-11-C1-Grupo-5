// almacen.js: unico archivo que sabe donde y como se guardan los datos.
// Usa MongoDB por medio de los modelos de Mongoose (src/models).

const modelos = require('../models');

function modelo(coleccion) {
    const encontrado = modelos[coleccion];
    if (!encontrado) throw new Error(`No hay modelo para la colección "${coleccion}"`);
    return encontrado;
}

// Quita los campos internos de Mongo: el resto del API no los conoce
function limpiar(documento) {
    if (!documento) return null;
    const { _id, __v, ...resto } = documento;
    return resto;
}

// Un valor que no se puede convertir al tipo del campo (por ejemplo "abc" en un codigo numerico)
// simplemente no coincide con ningun registro
function esErrorDeConversion(error) {
    return error.name === 'CastError';
}

async function listar(coleccion) {
    const documentos = await modelo(coleccion).find().lean();
    return documentos.map(limpiar);
}

async function buscar(coleccion, clave, valor) {
    try {
        const documento = await modelo(coleccion).findOne({ [clave]: valor }).lean();
        return limpiar(documento);
    } catch (error) {
        if (esErrorDeConversion(error)) return null;
        throw error;
    }
}

async function crear(coleccion, registro) {
    const documento = await modelo(coleccion).create(registro);
    return limpiar(documento.toObject());
}

// Devuelve el registro actualizado, o null si no existe
async function actualizar(coleccion, clave, valor, cambios) {
    try {
        const documento = await modelo(coleccion)
            .findOneAndUpdate({ [clave]: valor }, { $set: cambios }, { returnDocument: 'after', runValidators: true })
            .lean();
        return limpiar(documento);
    } catch (error) {
        if (esErrorDeConversion(error)) return null;
        throw error;
    }
}

// Devuelve true si elimino el registro, false si no existia
async function eliminar(coleccion, clave, valor) {
    try {
        const resultado = await modelo(coleccion).deleteOne({ [clave]: valor });
        return resultado.deletedCount > 0;
    } catch (error) {
        if (esErrorDeConversion(error)) return false;
        throw error;
    }
}

module.exports = { listar, buscar, crear, actualizar, eliminar };