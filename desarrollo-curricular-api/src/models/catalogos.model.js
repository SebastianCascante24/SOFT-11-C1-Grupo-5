const mongoose = require('mongoose');

// Los cinco catalogos comparten la misma forma; casas certificadoras no lleva descripcion.
// El nombre de la coleccion es el mismo que ya existe en Atlas (con guiones).
function crearModeloCatalogo(nombreModelo, coleccion, conDescripcion) {
    const campos = {
        codigo: { type: Number, required: true, unique: true },
        nombre: { type: String, required: true, trim: true, minlength: 3 },
        activo: { type: Boolean, default: true }
    };

    if (conDescripcion) {
        campos.descripcion = { type: String, trim: true, maxlength: 500, default: '' };
    }

    const esquema = new mongoose.Schema(campos, { collection: coleccion, versionKey: false });
    return mongoose.model(nombreModelo, esquema);
}

module.exports = {
    AreaSfia: crearModeloCatalogo('AreaSfia', 'areas-sfia', true),
    Tematica: crearModeloCatalogo('Tematica', 'tematicas', true),
    Metodologia: crearModeloCatalogo('Metodologia', 'metodologias', true),
    CasaCertificadora: crearModeloCatalogo('CasaCertificadora', 'casas-certificadoras', false),
    NivelComplejidad: crearModeloCatalogo('NivelComplejidad', 'niveles-complejidad', true)
};