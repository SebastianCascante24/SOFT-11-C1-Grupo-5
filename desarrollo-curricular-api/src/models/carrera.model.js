const mongoose = require('mongoose');

const esquema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    codigo: { type: String, required: true, unique: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    escuelaCodigo: { type: String, trim: true },
    directorId: { type: String, trim: true },
    director: { type: String, trim: true },
    activo: { type: Boolean, default: true },
    fechaRegistro: { type: Date, default: Date.now }
}, { collection: 'carreras', versionKey: false });

module.exports = mongoose.model('Carrera', esquema);
