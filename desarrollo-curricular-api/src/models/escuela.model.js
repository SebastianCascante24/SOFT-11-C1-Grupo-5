const mongoose = require('mongoose');

const esquema = new mongoose.Schema({
    codigo: { type: String, required: true, unique: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    director: { type: String, trim: true, default: '' },
    directorId: { type: String, trim: true },
    activo: { type: Boolean, default: true }
}, { collection: 'escuelas', versionKey: false });

module.exports = mongoose.model('Escuela', esquema);
