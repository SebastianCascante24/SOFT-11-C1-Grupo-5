const mongoose = require('mongoose');

const esquema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    identificacion: { type: String, required: true, unique: true, trim: true },
    nombre: { type: String, required: true, trim: true },
    telefono: { type: String, required: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    correoPersonal: { type: String, default: '', lowercase: true, trim: true },
    nacimiento: { type: String, required: true },
    genero: { type: String, required: true, enum: ['f', 'm', 'o', 'n'] },
    rol: { type: String, required: true, enum: ['admin', 'rectoria', 'vice', 'dc', 'dir'] },
    passwordHash: { type: String, required: true },
    activo: { type: Boolean, default: true },
    versionSesion: String,
    avatar: { type: String, default: '👤' },
    fechaRegistro: { type: Date, default: Date.now },
    fechaModificacion: { type: Date }
}, { collection: 'usuarios', versionKey: false });

module.exports = mongoose.model('Usuario', esquema);
